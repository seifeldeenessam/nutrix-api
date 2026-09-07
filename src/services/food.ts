import { Client, client as defaultClient, Prisma } from '@/database';
import { FoodSource } from '@/database/generated/enums';
import { CustomFoodPayload, FoodRepository, FoodResult, normalizeSearchKey } from '@/database/repositories/food';
import { generateFoodNutrition } from '@/lib/nutrition-ai';
import { NormalizedFood, searchUsda } from '@/lib/usda';
import { validateSchema } from '@/lib/utils';

const LOCAL_RESULT_THRESHOLD = 5;
const USDA_TOP_UP_LIMIT = 10;
const SEARCH_LIMIT = 20;
const GENERATE_LIMIT_PER_HOUR = 10;
const SOURCE_PRIORITY: Record<FoodSource, number> = { USDA: 0, CUSTOM: 1, LLM: 2 };

// Per-customer sliding-window limiter for the LLM generate endpoint. Module scope
// because services are constructed per request. Not persisted — resets on restart.
const generateHits = new Map<string, number[]>();

function checkGenerateRateLimit(customerId: string): void {
	const now = Date.now();
	const windowStart = now - 60 * 60 * 1000;
	const hits = (generateHits.get(customerId) ?? []).filter((t) => t > windowStart);
	if (hits.length >= GENERATE_LIMIT_PER_HOUR) {
		throw Object.assign(new Error("You've added a lot of new foods just now — try again in a bit."), { status: 429 });
	}
	hits.push(now);
	generateHits.set(customerId, hits);
}

type FoodRow = Prisma.FoodGetPayload<{ include: { servings: true } }>;

export class FoodService {
	constructor(private readonly client: Client = defaultClient) {}

	async search(query: string, customerId: string): Promise<{ results: FoodResult[]; canGenerate: boolean }> {
		validateSchema(FoodRepository.search(), { query });
		const key = normalizeSearchKey(query);

		let rows = await this.client.food.findMany({
			where: {
				AND: [this.visibilityWhere(customerId), { searchKey: { contains: key, mode: 'insensitive' } }]
			},
			include: { servings: true },
			take: SEARCH_LIMIT
		});

		if (rows.length < LOCAL_RESULT_THRESHOLD) {
			rows = rows.concat(await this.topUpFromUsda(query, rows));
		}

		const results = rows.map((r) => this.toFoodResult(r)).sort(this.byRelevance);
		return { results, canGenerate: results.length < LOCAL_RESULT_THRESHOLD };
	}

	async generate(query: string, customerId: string): Promise<FoodResult> {
		validateSchema(FoodRepository.search(), { query });
		checkGenerateRateLimit(customerId);
		const key = normalizeSearchKey(query);

		const cached = await this.client.food.findFirst({
			where: { AND: [this.visibilityWhere(customerId), { searchKey: key }] },
			include: { servings: true }
		});
		if (cached) return this.toFoodResult(cached);

		const generated = await generateFoodNutrition(query);
		const row = await this.upsertNormalized(generated, FoodSource.LLM, null);
		return this.toFoodResult(row);
	}

	async createCustom(customerId: string, payload: unknown): Promise<FoodResult> {
		validateSchema(FoodRepository.createCustom(), payload);
		const data = payload as CustomFoodPayload;
		const key = normalizeSearchKey(data.name);

		const row = await this.client.food.upsert({
			where: {
				source_searchKey_createdByCustomerId: {
					source: FoodSource.CUSTOM,
					searchKey: key,
					createdByCustomerId: customerId
				}
			},
			create: {
				name: data.name.trim(),
				searchKey: key,
				source: FoodSource.CUSTOM,
				calories: data.calories,
				protein: data.protein,
				carbohydrates: data.carbohydrates,
				fats: data.fats,
				micros: data.micros ?? Prisma.DbNull,
				verified: false,
				createdByCustomerId: customerId,
				servings: data.servings?.length ? { create: data.servings } : undefined
			},
			update: {
				name: data.name.trim(),
				calories: data.calories,
				protein: data.protein,
				carbohydrates: data.carbohydrates,
				fats: data.fats,
				micros: data.micros ?? Prisma.DbNull,
				servings: { deleteMany: {}, create: data.servings ?? [] }
			},
			include: { servings: true }
		});
		return this.toFoodResult(row);
	}

	async listCustom(customerId: string): Promise<FoodResult[]> {
		const rows = await this.client.food.findMany({
			where: { source: FoodSource.CUSTOM, createdByCustomerId: customerId },
			include: { servings: true },
			orderBy: { name: 'asc' }
		});
		return rows.map((r) => this.toFoodResult(r));
	}

	async deleteCustom(customerId: string, foodId: string): Promise<{ id: string }> {
		const existing = await this.client.food.findFirst({
			where: { id: foodId, source: FoodSource.CUSTOM, createdByCustomerId: customerId }
		});
		if (!existing) throw new Error('Food not found');
		await this.client.food.delete({ where: { id: foodId } });
		return { id: foodId };
	}

	async verify(foodId: string, payload: unknown): Promise<FoodResult> {
		validateSchema(FoodRepository.verify(), payload);
		const { verified } = payload as { verified: boolean };
		const existing = await this.client.food.findUnique({ where: { id: foodId } });
		if (!existing) throw new Error('Food not found');
		const row = await this.client.food.update({
			where: { id: foodId },
			data: { verified },
			include: { servings: true }
		});
		return this.toFoodResult(row);
	}

	// ---- helpers ----

	private visibilityWhere(customerId: string): Prisma.FoodWhereInput {
		return {
			OR: [{ source: { in: [FoodSource.USDA, FoodSource.LLM] } }, { verified: true }, { source: FoodSource.CUSTOM, createdByCustomerId: customerId }]
		};
	}

	private async topUpFromUsda(query: string, existing: FoodRow[]): Promise<FoodRow[]> {
		let normalized: NormalizedFood[];
		try {
			normalized = await searchUsda(query, USDA_TOP_UP_LIMIT);
		} catch (error) {
			console.error('USDA top-up failed', (error as Error).message);
			return [];
		}
		const seen = new Set(existing.map((r) => r.searchKey));
		const added: FoodRow[] = [];
		for (const food of normalized) {
			const key = normalizeSearchKey(food.name);
			if (seen.has(key)) continue;
			seen.add(key);
			added.push(await this.upsertNormalized(food, FoodSource.USDA, null));
		}
		return added;
	}

	private async upsertNormalized(food: NormalizedFood, source: FoodSource, createdByCustomerId: string | null): Promise<FoodRow> {
		const key = normalizeSearchKey(food.name);
		const base = {
			name: food.name,
			calories: food.per100g.calories,
			protein: food.per100g.protein,
			carbohydrates: food.per100g.carbohydrates,
			fats: food.per100g.fats,
			micros: food.micros ?? Prisma.DbNull,
			confidence: food.confidence ?? null,
			assumptions: food.assumptions ?? null,
			externalId: food.externalId ?? null,
			verified: source === FoodSource.USDA
		};

		// Postgres does not treat NULLs as equal, so the (source, searchKey, createdByCustomerId)
		// unique index cannot back an upsert for global (null-customer) rows. Find-then-write instead.
		const existing = await this.client.food.findFirst({ where: { source, searchKey: key, createdByCustomerId } });
		if (existing) {
			return this.client.food.update({ where: { id: existing.id }, data: base, include: { servings: true } });
		}
		return this.client.food.create({
			data: {
				...base,
				searchKey: key,
				source,
				createdByCustomerId,
				servings: food.servings?.length ? { create: food.servings } : undefined
			},
			include: { servings: true }
		});
	}

	private toFoodResult = (row: FoodRow): FoodResult => ({
		id: row.id,
		name: row.name,
		source: row.source,
		verified: row.verified,
		confidence: row.confidence,
		assumptions: row.assumptions,
		per100g: {
			calories: row.calories,
			protein: row.protein,
			carbohydrates: row.carbohydrates,
			fats: row.fats
		},
		servings: row.servings.map((s) => ({ label: s.label, grams: s.grams }))
	});

	private byRelevance = (a: FoodResult, b: FoodResult): number => {
		if (a.verified !== b.verified) return a.verified ? -1 : 1;
		if (SOURCE_PRIORITY[a.source] !== SOURCE_PRIORITY[b.source]) {
			return SOURCE_PRIORITY[a.source] - SOURCE_PRIORITY[b.source];
		}
		return a.name.localeCompare(b.name);
	};
}

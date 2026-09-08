import { normalizeSearchKey } from '@/database/repositories/food';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '../../generated/client';

const adapter = new PrismaPg({ connectionString: process.env['DATABASE_URL']! });
const client = new PrismaClient({ adapter });

const DEFAULT_PATH = join(process.cwd(), '../data/food-storage-data.json');

type Serving = { label: string; grams: number };
type FoodRow = {
	name: string;
	source: 'USDA' | 'CUSTOM' | 'LLM';
	calories: number;
	protein: number;
	carbohydrates: number;
	fats: number;
	micros?: Record<string, number> | null;
	verified?: boolean;
	confidence?: number | null;
	externalId?: string | null;
	assumptions?: string | null;
	servings?: Serving[];
};

async function main() {
	const path = process.argv[2] ?? DEFAULT_PATH;
	const rows = JSON.parse(readFileSync(path, 'utf8')) as FoodRow[];
	if (!Array.isArray(rows)) throw new Error('Expected a JSON array of foods');
	console.log(`Parsed ${rows.length} foods from ${path}`);

	// The (source, searchKey, createdByCustomerId) unique index never matches when
	// createdByCustomerId IS NULL (Postgres treats NULLs as distinct), so dedupe manually
	// against searchKeys already stored for global rows to stay idempotent on re-run.
	const existing = await client.food.findMany({ where: { createdByCustomerId: null }, select: { source: true, searchKey: true } });
	const seen = new Set(existing.map((r) => `${r.source}::${r.searchKey}`));

	let inserted = 0;
	let skipped = 0;

	for (const row of rows) {
		const searchKey = normalizeSearchKey(row.name);
		const dedupeKey = `${row.source}::${searchKey}`;
		if (seen.has(dedupeKey)) {
			skipped++;
			continue;
		}
		seen.add(dedupeKey);

		await client.food.create({
			data: {
				name: row.name,
				searchKey,
				source: row.source,
				calories: row.calories,
				protein: row.protein,
				carbohydrates: row.carbohydrates,
				fats: row.fats,
				micros: row.micros ?? undefined,
				verified: row.verified ?? false,
				confidence: row.confidence ?? null,
				externalId: row.externalId ?? null,
				assumptions: row.assumptions ?? null,
				createdByCustomerId: null,
				servings: row.servings?.length ? { create: row.servings.map((s) => ({ label: s.label, grams: s.grams })) } : undefined
			}
		});
		inserted++;
	}

	console.log(`Done. Inserted ${inserted} foods, skipped ${skipped} already present.`);
}

main()
	.then(async () => {
		await client.$disconnect();
	})
	.catch(async (e) => {
		console.error(e);
		await client.$disconnect();
		process.exit(1);
	});

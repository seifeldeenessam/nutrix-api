import { normalizeSearchKey } from '@/database/repositories/food';
import { fdcFoodToNormalized, type FdcFood } from '@/lib/usda';
import { PrismaPg } from '@prisma/adapter-pg';
import { readFileSync } from 'node:fs';
import { PrismaClient } from '../../generated/client';

const adapter = new PrismaPg({ connectionString: process.env['DATABASE_URL']! });
const client = new PrismaClient({ adapter });

const CHUNK = 500;

function loadFoods(path: string): FdcFood[] {
	const parsed = JSON.parse(readFileSync(path, 'utf8')) as unknown;
	// USDA downloads wrap the array under different keys depending on dataset.
	if (Array.isArray(parsed)) return parsed as FdcFood[];
	const obj = parsed as Record<string, unknown>;
	const arr = (obj['FoundationFoods'] as FdcFood[] | undefined) ?? (obj['SRLegacyFoods'] as FdcFood[] | undefined) ?? (obj['foods'] as FdcFood[] | undefined);
	if (!arr) throw new Error('Could not find a foods array in the JSON file');
	return arr;
}

async function main() {
	const path = process.argv[2];
	if (!path) throw new Error('Usage: tsx src/database/prisma/seed/food-usda.ts <path-to-usda-json>');

	const foods = loadFoods(path);
	console.log(`Parsed ${foods.length} USDA foods from ${path}`);

	const seen = new Set<string>();
	const rows = foods
		.map(fdcFoodToNormalized)
		.filter((f) => f.per100g.calories > 0 || f.per100g.protein > 0 || f.per100g.carbohydrates > 0 || f.per100g.fats > 0)
		.map((f) => {
			const searchKey = normalizeSearchKey(f.name);
			return {
				name: f.name,
				searchKey,
				source: 'USDA' as const,
				calories: f.per100g.calories,
				protein: f.per100g.protein,
				carbohydrates: f.per100g.carbohydrates,
				fats: f.per100g.fats,
				micros: f.micros ?? undefined,
				externalId: f.externalId ?? null,
				verified: true,
				createdByCustomerId: null
			};
		})
		.filter((r) => {
			if (seen.has(r.searchKey)) return false;
			seen.add(r.searchKey);
			return true;
		});

	let inserted = 0;
	for (let i = 0; i < rows.length; i += CHUNK) {
		const batch = rows.slice(i, i + CHUNK);
		const result = await client.food.createMany({ data: batch, skipDuplicates: true });
		inserted += result.count;
		console.log(`  ${Math.min(i + CHUNK, rows.length)}/${rows.length} processed (${inserted} inserted)`);
	}
	console.log(`Done. Inserted ${inserted} new foods.`);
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

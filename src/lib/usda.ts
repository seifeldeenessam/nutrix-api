export interface NormalizedFood {
	name: string;
	source: 'USDA' | 'LLM';
	externalId?: string;
	per100g: { calories: number; protein: number; carbohydrates: number; fats: number };
	micros?: Record<string, number>;
	servings?: { label: string; grams: number }[];
	confidence?: number;
	assumptions?: string;
}

export interface FdcFood {
	fdcId: number;
	description: string;
	dataType?: string;
	// Flat shape from the live search API, plus the nested shape from the bulk-download JSON.
	foodNutrients?: {
		nutrientNumber?: string;
		number?: string;
		value?: number;
		amount?: number;
		nutrient?: { number?: string };
	}[];
	foodPortions?: { gramWeight?: number; amount?: number; modifier?: string; measureUnit?: { name?: string } }[];
}

interface FdcSearchResponse {
	foods?: FdcFood[];
}

// USDA nutrient numbers. Foundation / SR Legacy values are already per 100 g.
const NUTRIENT = {
	calories: '208',
	protein: '203',
	fats: '204',
	carbohydrates: '205',
	fiber: '291',
	sugar: '269',
	sodium: '307',
	saturatedFat: '606'
} as const;

function readNutrient(food: FdcFood, code: string): number | undefined {
	const match = food.foodNutrients?.find((n) => (n.nutrientNumber ?? n.number ?? n.nutrient?.number) === code);
	if (!match) return undefined;
	const value = match.value ?? match.amount;
	return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function fdcFoodToNormalized(food: FdcFood): NormalizedFood {
	const micros: Record<string, number> = {};
	for (const [key, code] of Object.entries({
		fiber: NUTRIENT.fiber,
		sugar: NUTRIENT.sugar,
		sodium: NUTRIENT.sodium,
		saturatedFat: NUTRIENT.saturatedFat
	})) {
		const value = readNutrient(food, code);
		if (value !== undefined) micros[key] = value;
	}

	return {
		name: food.description.trim(),
		source: 'USDA',
		externalId: String(food.fdcId),
		per100g: {
			calories: readNutrient(food, NUTRIENT.calories) ?? 0,
			protein: readNutrient(food, NUTRIENT.protein) ?? 0,
			carbohydrates: readNutrient(food, NUTRIENT.carbohydrates) ?? 0,
			fats: readNutrient(food, NUTRIENT.fats) ?? 0
		},
		micros: Object.keys(micros).length ? micros : undefined,
		servings: buildServings(food)
	};
}

function buildServings(food: FdcFood): { label: string; grams: number }[] {
	const servings: { label: string; grams: number }[] = [{ label: '100 g', grams: 100 }];
	for (const portion of food.foodPortions ?? []) {
		const grams = portion.gramWeight;
		if (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0) continue;
		const unit = portion.measureUnit?.name && portion.measureUnit.name !== 'undetermined' ? portion.measureUnit.name : 'serving';
		const amount = typeof portion.amount === 'number' && portion.amount > 0 ? portion.amount : 1;
		const modifier = portion.modifier && portion.modifier !== unit ? ` ${portion.modifier}` : '';
		const label = `${amount} ${unit}${modifier}`.trim();
		if (!servings.some((s) => s.label === label)) servings.push({ label, grams });
		if (servings.length >= 5) break;
	}
	return servings;
}

export async function searchUsda(query: string, limit: number): Promise<NormalizedFood[]> {
	const apiKey = process.env['USDA_FDC_API_KEY'];
	if (!apiKey) throw new Error('USDA_FDC_API_KEY is not configured');

	const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
	url.searchParams.set('api_key', apiKey);
	url.searchParams.set('query', query);
	url.searchParams.set('pageSize', String(limit));
	url.searchParams.set('dataType', 'Foundation,SR Legacy,Survey (FNDDS)');

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 5000);
	try {
		const response = await fetch(url, { signal: controller.signal });
		if (!response.ok) throw new Error(`USDA search failed with status ${response.status}`);
		const data = (await response.json()) as FdcSearchResponse;
		return (data.foods ?? []).map(fdcFoodToNormalized).filter((f) => f.per100g.calories > 0 || f.per100g.protein > 0 || f.per100g.carbohydrates > 0 || f.per100g.fats > 0);
	} finally {
		clearTimeout(timeout);
	}
}

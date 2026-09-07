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
	foodNutrients?: { nutrientNumber?: string; number?: string; value?: number; amount?: number }[];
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
	const match = food.foodNutrients?.find((n) => (n.nutrientNumber ?? n.number) === code);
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
		servings: [{ label: '100 g', grams: 100 }]
	};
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

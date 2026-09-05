export interface EdamamFoodResult {
	name: string;
	calories: number;
	protein: number;
	carbohydrates: number;
	fats: number;
	quantity: number;
	unit: 'GRAM';
}

interface EdamamNutritionDataResponse {
	calories: number;
	totalWeight: number;
	totalNutrients?: Record<string, { quantity: number }>;
}

export async function searchFood(query: string): Promise<EdamamFoodResult> {
	const appId = process.env['EDAMAM_APP_ID'];
	const appKey = process.env['EDAMAM_APP_KEY'];

	if (!appId || !appKey) {
		throw new Error('Edamam credentials are not configured');
	}

	const url = new URL('https://api.edamam.com/api/nutrition-data');
	url.searchParams.set('app_id', appId);
	url.searchParams.set('app_key', appKey);
	url.searchParams.set('ingr', query);

	const response = await fetch(url);
	if (!response.ok) {
		throw new Error('Failed to reach Edamam');
	}

	const data = (await response.json()) as EdamamNutritionDataResponse;

	if (!data.calories || !data.totalNutrients) {
		throw new Error('No nutrition match found for this ingredient');
	}

	return {
		name: query,
		calories: Math.round(data.calories),
		protein: Math.round(data.totalNutrients['PROCNT']?.quantity ?? 0),
		carbohydrates: Math.round(data.totalNutrients['CHOCDF']?.quantity ?? 0),
		fats: Math.round(data.totalNutrients['FAT']?.quantity ?? 0),
		quantity: Math.round(data.totalWeight),
		unit: 'GRAM'
	};
}

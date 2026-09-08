import { IngredientUnit } from '@/database/generated/enums';

// Grams a single `unit` weighs. Volume units assume water density. PIECE/PACK
// carry no intrinsic mass, so they fall back to the linked food's first serving
// weight, then to 100 g. Mirrors ServingDetail.gramsPer in the iOS AddFoodView.
export function unitToGrams(unit: IngredientUnit, firstServingGrams?: number): number {
	switch (unit) {
		case 'GRAM':
		case 'MILLILITER':
			return 1;
		case 'LITER':
			return 1000;
		case 'OUNCE':
			return 28.35;
		case 'TABLESPOON':
			return 15;
		case 'TEASPOON':
			return 5;
		case 'CUP':
			return 240;
		case 'PIECE':
		case 'PACK':
			return firstServingGrams ?? 100;
	}
}

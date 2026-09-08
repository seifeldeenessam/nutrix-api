import { requiredNumber, requiredString } from '@/lib/schemas';
import z from 'zod';
import { IngredientUnit, SupplementUnit, WaterUnit } from '../generated/enums';

export class NutritionDiaryMealRepository {
	static create() {
		return z.object({ name: requiredString });
	}
}

export class NutritionDiaryMealDishRepository {
	static create() {
		return z.object({ name: requiredString });
	}
}

export class NutritionDiaryMealDishIngredientRepository {
	static unit = ['GRAM', 'MILLILITER', 'LITER', 'OUNCE', 'TABLESPOON', 'TEASPOON', 'CUP', 'PIECE', 'PACK'] satisfies IngredientUnit[];

	static create() {
		return z.object({
			name: requiredString,
			calories: requiredNumber,
			protein: requiredNumber,
			carbohydrates: requiredNumber,
			fats: requiredNumber,
			quantity: z.number().positive(),
			unit: z.enum(NutritionDiaryMealDishIngredientRepository.unit),
			foodId: z.uuid().optional()
		});
	}
}

export class NutritionDiarySupplementRepository {
	static unit = ['MILLIGRAM', 'MICROGRAM', 'IU'] satisfies SupplementUnit[];

	static create() {
		return z.object({
			name: requiredString,
			quantity: z.number().positive(),
			unit: z.enum(NutritionDiarySupplementRepository.unit)
		});
	}
}

export class NutritionDiaryWaterRepository {
	static unit = ['MILLILITER', 'OUNCE'] satisfies WaterUnit[];

	static create() {
		return z.object({
			amount: z.number().positive(),
			unit: z.enum(NutritionDiaryWaterRepository.unit)
		});
	}
}

export type NutritionDiaryMealCreatePayload = z.infer<ReturnType<typeof NutritionDiaryMealRepository.create>>;
export type NutritionDiaryMealDishCreatePayload = z.infer<ReturnType<typeof NutritionDiaryMealDishRepository.create>>;
export type NutritionDiaryMealDishIngredientCreatePayload = z.infer<ReturnType<typeof NutritionDiaryMealDishIngredientRepository.create>>;
export type NutritionDiarySupplementCreatePayload = z.infer<ReturnType<typeof NutritionDiarySupplementRepository.create>>;
export type NutritionDiaryWaterCreatePayload = z.infer<ReturnType<typeof NutritionDiaryWaterRepository.create>>;

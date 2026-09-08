import { requiredNumber, requiredString } from '@/lib/schemas';
import z from 'zod';
import { IngredientUnit } from '../generated/enums';

const UNITS = ['GRAM', 'MILLILITER', 'LITER', 'OUNCE', 'TABLESPOON', 'TEASPOON', 'CUP', 'PIECE', 'PACK'] satisfies IngredientUnit[];

const dishIngredientSchema = z.object({
	name: requiredString,
	calories: requiredNumber.max(900),
	protein: requiredNumber,
	carbohydrates: requiredNumber,
	fats: requiredNumber,
	quantity: z.number().positive(),
	unit: z.enum(UNITS),
	foodId: z.uuid().optional()
});

const ingredientsArray = z.array(dishIngredientSchema).min(1).max(20);

export class NutritionDishRepository {
	static createTemplate() {
		return z.object({ name: requiredString, ingredients: ingredientsArray });
	}

	static updateTemplate() {
		return z
			.object({ name: requiredString.optional(), ingredients: ingredientsArray.optional() })
			.refine((v) => v.name !== undefined || v.ingredients !== undefined, { message: 'name or ingredients required' });
	}

	static logDish() {
		return z
			.object({
				mealName: requiredString,
				multiplier: z.number().positive().optional(),
				templateId: z.uuid().optional(),
				dishName: requiredString.optional(),
				ingredients: ingredientsArray.optional()
			})
			.refine((v) => (v.templateId !== undefined) !== (v.dishName !== undefined && v.ingredients !== undefined), {
				message: 'provide either templateId or (dishName + ingredients)'
			});
	}
}

export type DishIngredientPayload = z.infer<typeof dishIngredientSchema>;
export type CreateTemplatePayload = z.infer<ReturnType<typeof NutritionDishRepository.createTemplate>>;
export type UpdateTemplatePayload = z.infer<ReturnType<typeof NutritionDishRepository.updateTemplate>>;
export type LogDishPayload = z.infer<ReturnType<typeof NutritionDishRepository.logDish>>;

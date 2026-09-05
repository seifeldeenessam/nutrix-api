import { Refined } from '@/lib/schemas';
import z from 'zod';
import { RestrictionKind } from '../generated/enums';

export class NutritionRepository {
	static restriction = [
		'GLUTEN_FREE',
		'LACTOSE_INTOLERANCE',
		'NUT_ALLERGY',
		'SHELLFISH_ALLERGY',
		'EGG_ALLERGY',
		'SOY_ALLERGY',
		'DIABETIC',
		'KIDNEY_DISEASE'
	] satisfies RestrictionKind[];

	static get() {
		return z.object({
			id: z.uuid(),
			restrictions: z.array(z.enum(NutritionRepository.restriction)),
			customerId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}
}

export class NutritionGoalRepository {
	static get() {
		return z.object({
			id: z.uuid(),
			targetCalories: z.number(),
			targetProtein: z.number(),
			targetCarbohydrates: z.number(),
			targetFats: z.number(),
			targetWaterIntake: z.number().nullable(),
			nutritionId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}

	static update() {
		return Refined({
			targetCalories: z.number().optional(),
			targetProtein: z.number().optional(),
			targetCarbohydrates: z.number().optional(),
			targetFats: z.number().optional(),
			targetWaterIntake: z.number().optional()
		});
	}
}

export type Nutrition = z.infer<ReturnType<typeof NutritionRepository.get>>;
export type NutritionGoal = z.infer<ReturnType<typeof NutritionGoalRepository.get>>;
export type NutritionGoalUpdatePayload = z.infer<ReturnType<typeof NutritionGoalRepository.update>>;

import { CustomerActivityLevel, CustomerGender, PhysiqueGoalKind } from '@/database/generated/enums';

export interface NutritionGoalInput {
	weight: number;
	height: number;
	birthdate: Date;
	gender: CustomerGender;
	activityLevel: CustomerActivityLevel;
	goalKind: PhysiqueGoalKind;
}

export interface NutritionGoalValues {
	targetCalories: number;
	targetProtein: number;
	targetCarbohydrates: number;
	targetFats: number;
	targetWaterIntake: number;
}

// Mifflin-St Jeor activity multipliers (Mifflin et al., 1990).
const ACTIVITY_MULTIPLIERS: Record<CustomerActivityLevel, number> = {
	SEDENTARY: 1.2,
	LIGHTLY_ACTIVE: 1.375,
	MODERATELY_ACTIVE: 1.55,
	VERY_ACTIVE: 1.725
};

// Standard deficit/surplus for weight-change goals; endurance/maintenance stay at TDEE.
const GOAL_ADJUSTMENTS: Record<PhysiqueGoalKind, number> = {
	LOSE_WEIGHT: -0.2,
	GAIN_WEIGHT: 0.15,
	MAINTAIN_WEIGHT: 0,
	IMPROVE_ENDURANCE: 0
};

function getAgeInYears(birthdate: Date): number {
	const diffMs = Date.now() - birthdate.getTime();
	return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
}

export function calculateNutritionGoal(input: NutritionGoalInput): NutritionGoalValues {
	const age = getAgeInYears(input.birthdate);

	const bmr =
		input.gender === 'MALE'
			? 10 * input.weight + 6.25 * input.height - 5 * age + 5
			: 10 * input.weight + 6.25 * input.height - 5 * age - 161;

	const tdee = bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];
	const targetCalories = Math.round(tdee * (1 + GOAL_ADJUSTMENTS[input.goalKind]));

	// Protein at 2g/kg bodyweight (common target for an active/training population).
	const targetProtein = Math.round(input.weight * 2);
	const proteinCalories = targetProtein * 4;

	// Fat at 25% of total calories; remaining calories go to carbohydrates.
	const fatCalories = targetCalories * 0.25;
	const targetFats = Math.round(fatCalories / 9);
	const targetCarbohydrates = Math.round(Math.max(0, targetCalories - proteinCalories - fatCalories) / 4);

	// ~33ml per kg bodyweight is a standard baseline water intake recommendation.
	const targetWaterIntake = Math.round(input.weight * 33);

	return { targetCalories, targetProtein, targetCarbohydrates, targetFats, targetWaterIntake };
}

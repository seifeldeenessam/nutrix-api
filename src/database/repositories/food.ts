import { requiredNumber, requiredString } from '@/lib/schemas';
import z from 'zod';

export function normalizeSearchKey(name: string): string {
	return name.toLowerCase().trim().replace(/\s+/g, ' ');
}

const servingSchema = z.object({ label: requiredString, grams: z.number().positive() });

export class FoodRepository {
	static search() {
		return z.object({ query: requiredString });
	}

	static createCustom() {
		return z.object({
			name: requiredString,
			calories: requiredNumber.max(900),
			protein: requiredNumber,
			carbohydrates: requiredNumber,
			fats: requiredNumber,
			micros: z.record(z.string(), z.number()).optional(),
			servings: z.array(servingSchema).max(10).optional()
		});
	}

	static verify() {
		return z.object({ verified: z.boolean() });
	}
}

export type FoodSearchPayload = z.infer<ReturnType<typeof FoodRepository.search>>;
export type CustomFoodPayload = z.infer<ReturnType<typeof FoodRepository.createCustom>>;
export type VerifyFoodPayload = z.infer<ReturnType<typeof FoodRepository.verify>>;

export interface FoodResult {
	id: string;
	name: string;
	source: 'USDA' | 'CUSTOM' | 'LLM';
	verified: boolean;
	confidence: number | null;
	assumptions: string | null;
	per100g: { calories: number; protein: number; carbohydrates: number; fats: number };
	servings: { label: string; grams: number }[];
}

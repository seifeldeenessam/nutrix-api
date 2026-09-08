import { mistral, MISTRAL_MODEL } from '@/lib/mistral';
import { z } from 'zod';

export interface NormalizedFood {
	name: string;
	source: 'LLM';
	externalId?: string;
	per100g: { calories: number; protein: number; carbohydrates: number; fats: number };
	micros?: Record<string, number>;
	servings?: { label: string; grams: number }[];
	confidence?: number;
	assumptions?: string;
}

export class FoodGenerationError extends Error {
	status = 422;
	constructor(message = "Couldn't get reliable nutrition data for that. Try adding it as a custom food.") {
		super(message);
		this.name = 'FoodGenerationError';
	}
}

export class AiUnavailableError extends Error {
	status = 503;
	constructor(message = 'The nutrition estimator is temporarily unavailable — please try again.') {
		super(message);
		this.name = 'AiUnavailableError';
	}
}

const AiFoodSchema = z.object({
	name: z.string().min(1),
	calories: z.number(),
	protein: z.number(),
	carbohydrates: z.number(),
	fats: z.number(),
	fiber: z.number().nullable().optional(),
	sugar: z.number().nullable().optional(),
	sodium: z.number().nullable().optional(),
	saturatedFat: z.number().nullable().optional(),
	servings: z
		.array(z.object({ label: z.string().min(1), grams: z.number().positive() }))
		.max(3)
		.optional(),
	confidence: z.number().min(0).max(1),
	assumptions: z.string().optional()
});

type AiFood = z.infer<typeof AiFoodSchema>;

const SYSTEM_PROMPT = [
	'You are a nutrition database. Given a food description, return its nutrition facts.',
	'All macro values are grams PER 100 GRAMS of the edible food, except calories which is kcal per 100 g.',
	'Return a normalized canonical name for the food.',
	'Provide 1 to 3 common serving sizes with their weight in grams.',
	'Provide a confidence score between 0 and 1 for how reliable your numbers are.',
	'If the description is ambiguous, state the assumptions you made in the assumptions field.',
	'Only include fiber/sugar/sodium/saturatedFat when you are reasonably sure of them.'
].join(' ');

function isPlausible(food: AiFood): boolean {
	const { calories, protein, carbohydrates, fats } = food;
	if (![calories, protein, carbohydrates, fats].every(Number.isFinite)) return false;
	if (calories < 0 || calories > 900) return false;
	if (protein < 0 || carbohydrates < 0 || fats < 0) return false;
	if (calories === 0) return true;
	const atwater = 4 * protein + 4 * carbohydrates + 9 * fats;
	return Math.abs(atwater - calories) <= 0.3 * calories;
}

function toNormalized(food: AiFood): NormalizedFood {
	const micros: Record<string, number> = {};
	for (const key of ['fiber', 'sugar', 'sodium', 'saturatedFat'] as const) {
		const value = food[key];
		if (typeof value === 'number' && Number.isFinite(value)) micros[key] = value;
	}
	return {
		name: food.name.trim(),
		source: 'LLM',
		per100g: {
			calories: food.calories,
			protein: food.protein,
			carbohydrates: food.carbohydrates,
			fats: food.fats
		},
		micros: Object.keys(micros).length ? micros : undefined,
		servings: food.servings,
		confidence: food.confidence,
		assumptions: food.assumptions
	};
}

async function callModel(query: string): Promise<unknown> {
	// SDK >= 1.5 exposes chat.parse which accepts a Zod schema and returns `.choices[0].message.parsed`.
	const response = await mistral.chat.parse({
		model: MISTRAL_MODEL,
		temperature: 0,
		messages: [
			{ role: 'system', content: SYSTEM_PROMPT },
			{ role: 'user', content: query }
		],
		responseFormat: AiFoodSchema
	});
	return response.choices?.[0]?.message?.parsed;
}

export async function generateFoodNutrition(query: string): Promise<NormalizedFood> {
	let raw: unknown;
	try {
		raw = await callModel(query);
	} catch (firstError) {
		const status = (firstError as { statusCode?: number }).statusCode ?? 0;
		const retryable = status === 429 || status >= 500 || status === 0;
		if (!retryable) throw new AiUnavailableError();
		await new Promise((r) => setTimeout(r, 600));
		try {
			raw = await callModel(query);
		} catch {
			throw new AiUnavailableError();
		}
	}

	const parsed = AiFoodSchema.safeParse(raw);
	if (!parsed.success) throw new FoodGenerationError();
	if (!isPlausible(parsed.data)) throw new FoodGenerationError();
	return toNormalized(parsed.data);
}

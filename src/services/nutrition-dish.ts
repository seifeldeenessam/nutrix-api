import { Client, client as defaultClient } from '@/database';
import { CreateTemplatePayload, NutritionDishRepository, UpdateTemplatePayload } from '@/database/repositories/nutrition-dish';
import { unitToGrams } from '@/lib/nutrition-units';
import { validateSchema } from '@/lib/utils';

const withIngredients = { ingredients: true } as const;

export class NutritionDishService {
	constructor(private readonly client: Client = defaultClient) {}

	async list(customerId: string) {
		return this.client.nutritionDiaryMealDish.findMany({
			where: { customerId },
			include: withIngredients,
			orderBy: { updatedAt: 'desc' }
		});
	}

	async get(customerId: string, id: string) {
		return this.assertOwnership(customerId, id);
	}

	async create(customerId: string, payload: unknown) {
		validateSchema(NutritionDishRepository.createTemplate(), payload);
		const data = payload as CreateTemplatePayload;
		return this.client.nutritionDiaryMealDish.create({
			data: {
				name: data.name.trim(),
				customerId,
				ingredients: { create: data.ingredients.map(toIngredientCreate) }
			},
			include: withIngredients
		});
	}

	async update(customerId: string, id: string, payload: unknown) {
		validateSchema(NutritionDishRepository.updateTemplate(), payload);
		const data = payload as UpdateTemplatePayload;
		await this.assertOwnership(customerId, id);
		return this.client.nutritionDiaryMealDish.update({
			where: { id },
			data: {
				...(data.name !== undefined ? { name: data.name.trim() } : {}),
				...(data.ingredients !== undefined
					? { ingredients: { deleteMany: {}, create: data.ingredients.map(toIngredientCreate) } }
					: {})
			},
			include: withIngredients
		});
	}

	async remove(customerId: string, id: string) {
		await this.assertOwnership(customerId, id);
		await this.client.nutritionDiaryMealDish.delete({ where: { id } });
		return { id };
	}

	async resync(customerId: string, id: string) {
		const dish = await this.assertOwnership(customerId, id);
		const linked = dish.ingredients.filter((i) => i.foodId);
		const foods = await this.client.food.findMany({
			where: { id: { in: linked.map((i) => i.foodId as string) } },
			include: { servings: true }
		});
		const byId = new Map(foods.map((f) => [f.id, f]));

		await this.client.$transaction(
			linked.flatMap((ingredient) => {
				const food = byId.get(ingredient.foodId as string);
				if (!food) return [];
				const grams = ingredient.quantity * unitToGrams(ingredient.unit, food.servings[0]?.grams);
				const factor = grams / 100;
				return [
					this.client.nutritionDiaryMealDishIngredient.update({
						where: { id: ingredient.id },
						data: {
							calories: Math.round(food.calories * factor),
							protein: Math.round(food.protein * factor),
							carbohydrates: Math.round(food.carbohydrates * factor),
							fats: Math.round(food.fats * factor)
						}
					})
				];
			})
		);

		return this.assertOwnership(customerId, id);
	}

	private async assertOwnership(customerId: string, id: string) {
		const dish = await this.client.nutritionDiaryMealDish.findFirst({
			where: { id, customerId },
			include: withIngredients
		});
		if (!dish) throw new Error('Dish not found');
		return dish;
	}
}

function toIngredientCreate(i: CreateTemplatePayload['ingredients'][number]) {
	return {
		name: i.name.trim(),
		calories: Math.round(i.calories),
		protein: Math.round(i.protein),
		carbohydrates: Math.round(i.carbohydrates),
		fats: Math.round(i.fats),
		quantity: i.quantity,
		unit: i.unit,
		foodId: i.foodId ?? null
	};
}

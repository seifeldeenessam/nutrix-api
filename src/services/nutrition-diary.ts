import { Client, client as defaultClient, Prisma } from '@/database';
import {
	NutritionDiaryMealCreatePayload,
	NutritionDiaryMealDishCreatePayload,
	NutritionDiaryMealDishIngredientCreatePayload,
	NutritionDiaryMealDishIngredientRepository,
	NutritionDiaryMealDishRepository,
	NutritionDiaryMealRepository,
	NutritionDiarySupplementCreatePayload,
	NutritionDiarySupplementRepository,
	NutritionDiaryWaterCreatePayload,
	NutritionDiaryWaterRepository
} from '@/database/repositories/nutrition-diary';
import { DishIngredientPayload, LogDishPayload, NutritionDishRepository } from '@/database/repositories/nutrition-dish';
import { validateSchema } from '@/lib/utils';

export class NutritionDiaryService {
	constructor(private readonly client: Client = defaultClient) {}

	private include = {
		meals: { include: { dishes: { include: { ingredients: true } } } },
		supplements: true,
		waters: true
	} satisfies Prisma.NutritionDiaryInclude;

	async getOrCreateDiary(customerId: string, date: string) {
		const nutrition = await this.client.nutrition.findUniqueOrThrow({ where: { customerId } });
		const parsedDate = new Date(date);

		return await this.client.nutritionDiary.upsert({
			where: { nutritionId_date: { nutritionId: nutrition.id, date: parsedDate } },
			update: {},
			create: { nutritionId: nutrition.id, date: parsedDate },
			include: this.include
		});
	}

	async addMeal(customerId: string, diaryId: string, payload: NutritionDiaryMealCreatePayload) {
		validateSchema(NutritionDiaryMealRepository.create(), payload);
		await this.assertDiaryOwnership(customerId, diaryId);
		return await this.client.nutritionDiaryMeal.create({
			data: { name: payload.name, diaryId },
			include: { dishes: { include: { ingredients: true } } }
		});
	}

	async removeMeal(customerId: string, mealId: string) {
		await this.assertMealOwnership(customerId, mealId);
		return await this.client.nutritionDiaryMeal.delete({ where: { id: mealId } });
	}

	async addDish(customerId: string, mealId: string, payload: NutritionDiaryMealDishCreatePayload) {
		validateSchema(NutritionDiaryMealDishRepository.create(), payload);
		await this.assertMealOwnership(customerId, mealId);
		return await this.client.nutritionDiaryMealDish.create({ data: { name: payload.name, mealId }, include: { ingredients: true } });
	}

	async removeDish(customerId: string, dishId: string) {
		await this.assertDishOwnership(customerId, dishId);
		return await this.client.nutritionDiaryMealDish.delete({ where: { id: dishId } });
	}

	async addIngredient(customerId: string, dishId: string, payload: NutritionDiaryMealDishIngredientCreatePayload) {
		validateSchema(NutritionDiaryMealDishIngredientRepository.create(), payload);
		await this.assertDishOwnership(customerId, dishId);
		return await this.client.nutritionDiaryMealDishIngredient.create({ data: { ...payload, dishId } });
	}

	async removeIngredient(customerId: string, ingredientId: string) {
		await this.assertIngredientOwnership(customerId, ingredientId);
		return await this.client.nutritionDiaryMealDishIngredient.delete({ where: { id: ingredientId } });
	}

	async logDish(customerId: string, diaryId: string, payload: unknown) {
		validateSchema(NutritionDishRepository.logDish(), payload);
		const data = payload as LogDishPayload;
		await this.assertDiaryOwnership(customerId, diaryId);

		let dishName: string;
		let ingredients: DishIngredientPayload[];

		if (data.templateId) {
			const template = await this.client.nutritionDiaryMealDish.findFirst({
				where: { id: data.templateId, customerId },
				include: { ingredients: true }
			});
			if (!template) throw new Error('Dish not found');
			dishName = template.name;
			ingredients = template.ingredients.map((i) => ({
				name: i.name,
				calories: i.calories,
				protein: i.protein,
				carbohydrates: i.carbohydrates,
				fats: i.fats,
				quantity: i.quantity,
				unit: i.unit,
				foodId: i.foodId ?? undefined
			}));
		} else {
			dishName = (data.dishName as string).trim();
			ingredients = data.ingredients as DishIngredientPayload[];
		}

		const multiplier = data.multiplier ?? 1;

		return this.client.$transaction(async (tx) => {
			const meal =
				(await tx.nutritionDiaryMeal.findFirst({ where: { diaryId, name: data.mealName } })) ??
				(await tx.nutritionDiaryMeal.create({ data: { diaryId, name: data.mealName } }));

			const dish = await tx.nutritionDiaryMealDish.create({ data: { mealId: meal.id, name: dishName } });

			await tx.nutritionDiaryMealDishIngredient.createMany({
				data: ingredients.map((i) => ({
					dishId: dish.id,
					name: i.name.trim(),
					unit: i.unit,
					foodId: i.foodId ?? null,
					quantity: i.quantity * multiplier,
					calories: Math.round(i.calories * multiplier),
					protein: Math.round(i.protein * multiplier),
					carbohydrates: Math.round(i.carbohydrates * multiplier),
					fats: Math.round(i.fats * multiplier)
				}))
			});

			return tx.nutritionDiaryMealDish.findUniqueOrThrow({ where: { id: dish.id }, include: { ingredients: true } });
		});
	}

	async addSupplement(customerId: string, diaryId: string, payload: NutritionDiarySupplementCreatePayload) {
		validateSchema(NutritionDiarySupplementRepository.create(), payload);
		await this.assertDiaryOwnership(customerId, diaryId);
		return await this.client.nutritionDiarySupplement.create({ data: { ...payload, diaryId } });
	}

	async removeSupplement(customerId: string, supplementId: string) {
		const supplement = await this.client.nutritionDiarySupplement.findFirst({
			where: { id: supplementId, diary: { nutrition: { customerId } } }
		});
		if (!supplement) throw new Error('Supplement not found');
		return await this.client.nutritionDiarySupplement.delete({ where: { id: supplementId } });
	}

	async addWater(customerId: string, diaryId: string, payload: NutritionDiaryWaterCreatePayload) {
		validateSchema(NutritionDiaryWaterRepository.create(), payload);
		await this.assertDiaryOwnership(customerId, diaryId);
		return await this.client.nutritionDiaryWater.create({ data: { ...payload, diaryId } });
	}

	async removeWater(customerId: string, waterId: string) {
		const water = await this.client.nutritionDiaryWater.findFirst({ where: { id: waterId, diary: { nutrition: { customerId } } } });
		if (!water) throw new Error('Water entry not found');
		return await this.client.nutritionDiaryWater.delete({ where: { id: waterId } });
	}

	async getSummary(customerId: string, range: '7d' | '30d') {
		const days = range === '30d' ? 30 : 7;
		const since = new Date();
		since.setDate(since.getDate() - (days - 1));
		since.setHours(0, 0, 0, 0);

		const nutrition = await this.client.nutrition.findUniqueOrThrow({ where: { customerId }, include: { goal: true } });

		const diaries = await this.client.nutritionDiary.findMany({
			where: { nutritionId: nutrition.id, date: { gte: since } },
			include: { meals: { include: { dishes: { include: { ingredients: true } } } }, waters: true },
			orderBy: { date: 'asc' }
		});

		return diaries.map((diary) => {
			const ingredients = diary.meals.flatMap((meal) => meal.dishes.flatMap((dish) => dish.ingredients));

			return {
				date: diary.date,
				calories: ingredients.reduce((sum, i) => sum + i.calories, 0),
				protein: ingredients.reduce((sum, i) => sum + i.protein, 0),
				carbohydrates: ingredients.reduce((sum, i) => sum + i.carbohydrates, 0),
				fats: ingredients.reduce((sum, i) => sum + i.fats, 0),
				water: diary.waters.reduce((sum, w) => sum + w.amount, 0),
				goal: nutrition.goal
			};
		});
	}

	private async assertDiaryOwnership(customerId: string, diaryId: string) {
		const diary = await this.client.nutritionDiary.findFirst({ where: { id: diaryId, nutrition: { customerId } } });
		if (!diary) throw new Error('Diary not found');
	}

	private async assertMealOwnership(customerId: string, mealId: string) {
		const meal = await this.client.nutritionDiaryMeal.findFirst({ where: { id: mealId, diary: { nutrition: { customerId } } } });
		if (!meal) throw new Error('Meal not found');
	}

	private async assertDishOwnership(customerId: string, dishId: string) {
		const dish = await this.client.nutritionDiaryMealDish.findFirst({
			where: { id: dishId, meal: { diary: { nutrition: { customerId } } } }
		});
		if (!dish) throw new Error('Dish not found');
	}

	private async assertIngredientOwnership(customerId: string, ingredientId: string) {
		const ingredient = await this.client.nutritionDiaryMealDishIngredient.findFirst({
			where: { id: ingredientId, dish: { meal: { diary: { nutrition: { customerId } } } } }
		});
		if (!ingredient) throw new Error('Ingredient not found');
	}
}

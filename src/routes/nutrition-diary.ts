import { client } from '@/database';
import { NutritionDiaryService } from '@/services/nutrition-diary';
import type { Router } from 'express';

const ENDPOINT = '/nutrition/diary';

export default (router: Router) => {
	router.get(`${ENDPOINT}/summary`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		const range = (req.query['range'] as '7d' | '30d') || '7d';
		try {
			return res.status(200).json(await new NutritionDiaryService(client).getSummary(customerId, range));
		} catch (error) {
			return next(error);
		}
	});

	router.get(ENDPOINT, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		const date = req.query['date'] as string;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).getOrCreateDiary(customerId, date));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:diaryId/meals`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).addMeal(customerId, req.params['diaryId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:diaryId/log-dish`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).logDish(customerId, req.params['diaryId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/meals/:mealId`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).removeMeal(customerId, req.params['mealId'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/meals/:mealId/dishes`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).addDish(customerId, req.params['mealId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/dishes/:dishId`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).removeDish(customerId, req.params['dishId'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/dishes/:dishId/ingredients`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).addIngredient(customerId, req.params['dishId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/ingredients/:ingredientId`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).removeIngredient(customerId, req.params['ingredientId'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:diaryId/supplements`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).addSupplement(customerId, req.params['diaryId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/supplements/:supplementId`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).removeSupplement(customerId, req.params['supplementId'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:diaryId/water`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).addWater(customerId, req.params['diaryId'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/water/:waterId`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionDiaryService(client).removeWater(customerId, req.params['waterId'] as string));
		} catch (error) {
			return next(error);
		}
	});
};

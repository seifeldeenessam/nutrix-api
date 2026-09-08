import { client } from '@/database';
import { NutritionDishService } from '@/services/nutrition-dish';
import type { Router } from 'express';

const ENDPOINT = '/nutrition/dishes';

export default (router: Router) => {
	router.post(ENDPOINT, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).create(customerId, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.get(ENDPOINT, async (_req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).list(customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.get(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).get(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.patch(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).update(customerId, req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).remove(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:id/resync`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new NutritionDishService(client).resync(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});
};

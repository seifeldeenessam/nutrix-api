import { NutritionService } from '@/services/nutrition';
import { client } from '@/database';
import type { Router } from 'express';

const ENDPOINT = '/nutrition';

export default (router: Router) => {
	router.get(`${ENDPOINT}/goal`, async (_req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionService(client).findGoal(customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.patch(`${ENDPOINT}/goal`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionService(client).updateGoal(customerId, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/goal/calculate`, async (_req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new NutritionService(client).recalculateGoal(customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/food-search`, async (req, res, next) => {
		try {
			return res.status(200).json(await new NutritionService(client).searchFood(req.body.query));
		} catch (error) {
			return next(error);
		}
	});
};

import { client } from '@/database';
import { FoodService } from '@/services/food';
import type { Router } from 'express';

const ENDPOINT = '/nutrition';

export default (router: Router) => {
	router.post(`${ENDPOINT}/food-search`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new FoodService(client).search(req.body.query, customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/food-search/generate`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new FoodService(client).generate(req.body.query, customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/foods`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new FoodService(client).createCustom(customerId, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.get(`${ENDPOINT}/foods/mine`, async (_req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new FoodService(client).listCustom(customerId));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/foods/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer as string;
		try {
			return res.status(200).json(await new FoodService(client).deleteCustom(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.patch(`${ENDPOINT}/foods/:id/verify`, async (req, res, next) => {
		try {
			if (!res.locals['entities'].admin) throw new Error('Forbidden');
			return res.status(200).json(await new FoodService(client).verify(req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});
};

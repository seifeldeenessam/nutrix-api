import { WorkoutService } from '@/services/workout';
import { client } from '@/database';
import type { Router } from 'express';

const ENDPOINT = '/workout/sessions';

export default (router: Router) => {
	router.post(ENDPOINT, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).createSession(customerId, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.get(ENDPOINT, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		const date = req.query['date'] as string | undefined;
		try {
			return res.status(200).json(await new WorkoutService(client).listSessions(customerId, date));
		} catch (error) {
			return next(error);
		}
	});

	router.get(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).getSession(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.patch(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res
				.status(200)
				.json(await new WorkoutService(client).updateSession(customerId, req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).deleteSession(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/:id/exercises`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).addExercise(customerId, req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/exercises/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).removeExercise(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/exercises/:id/sets`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).addSet(customerId, req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.patch(`${ENDPOINT}/sets/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).updateSet(customerId, req.params['id'] as string, req.body));
		} catch (error) {
			return next(error);
		}
	});

	router.delete(`${ENDPOINT}/sets/:id`, async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		try {
			return res.status(200).json(await new WorkoutService(client).removeSet(customerId, req.params['id'] as string));
		} catch (error) {
			return next(error);
		}
	});

	router.get('/workout/progress/:exerciseId', async (req, res, next) => {
		const customerId = res.locals['entities'].customer;
		const range = (req.query['range'] as '30d' | '90d' | 'all') || '30d';
		try {
			return res
				.status(200)
				.json(await new WorkoutService(client).getProgress(customerId, req.params['exerciseId'] as string, range));
		} catch (error) {
			return next(error);
		}
	});
};

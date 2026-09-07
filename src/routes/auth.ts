import { client } from '@/database';
import { AuthService } from '@/services/auth';
import type { Router } from 'express';

const ENDPOINT = '/auth';

export default (router: Router) => {
	router.post(`${ENDPOINT}/initiate`, async (req, res, next) => {
		const payload = req.body;

		try {
			return res.status(200).json(await new AuthService(client).initiate(payload));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/verify`, async (req, res, next) => {
		const payload = req.body;

		try {
			return res.status(200).json(await new AuthService(client).verify(payload));
		} catch (error) {
			return next(error);
		}
	});

	router.post(`${ENDPOINT}/refresh`, async (req, res, next) => {
		const payload = req.body;

		try {
			return res.status(200).json(await new AuthService(client).refresh(payload));
		} catch (error) {
			return next(error);
		}
	});
};

import { client } from '@/database';
import { CustomerService } from '@/services/customers';
import type { Router } from 'express';

const ENDPOINT = '/register';

export default (router: Router) => {
	router.post(`${ENDPOINT}/customer`, async (req, res, next) => {
		const payload = req.body;

		try {
			return res.status(200).json(await new CustomerService(client).create(payload));
		} catch (error) {
			return next(error);
		}
	});
};

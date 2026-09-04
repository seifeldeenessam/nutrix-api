import { UserService } from '@/services/users';
import { client } from '@/database';
import type { Router } from 'express';

const ENDPOINT = '/users';

export default (router: Router) => {
	router.get(ENDPOINT, async (_req, res, next) => {
		const userId = res.locals.entities.user;

		try {
			return res.status(200).json(await new UserService(client).find({ id: userId }));
		} catch (error) {
			return next(error);
		}
	});
};

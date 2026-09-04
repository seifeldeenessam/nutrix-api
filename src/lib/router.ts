import { Router } from 'express';

import auth from '@/routes/auth';
import register from '@/routes/register';
import users from '@/routes/users';

const router = Router();

export default (): Router => {
	auth(router);
	register(router);
	users(router);

	return router;
};

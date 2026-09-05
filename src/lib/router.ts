import { Router } from 'express';

import auth from '@/routes/auth';
import nutrition from '@/routes/nutrition';
import nutritionDiary from '@/routes/nutrition-diary';
import register from '@/routes/register';
import users from '@/routes/users';

const router = Router();

export default (): Router => {
	auth(router);
	register(router);
	users(router);
	nutrition(router);
	nutritionDiary(router);

	return router;
};

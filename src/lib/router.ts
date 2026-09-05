import { Router } from 'express';

import auth from '@/routes/auth';
import exercises from '@/routes/exercises';
import nutrition from '@/routes/nutrition';
import nutritionDiary from '@/routes/nutrition-diary';
import register from '@/routes/register';
import users from '@/routes/users';
import workout from '@/routes/workout';

const router = Router();

export default (): Router => {
	auth(router);
	register(router);
	users(router);
	nutrition(router);
	nutritionDiary(router);
	exercises(router);
	workout(router);

	return router;
};

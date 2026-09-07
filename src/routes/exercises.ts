import { client } from '@/database';
import type { MuscleGroup } from '@/database/generated/enums';
import { ExerciseService } from '@/services/exercises';
import type { Router } from 'express';

const ENDPOINT = '/exercises';

export default (router: Router) => {
	router.get(ENDPOINT, async (req, res, next) => {
		const search = req.query['search'] as string | undefined;
		const muscleGroup = req.query['muscleGroup'] as MuscleGroup | undefined;
		try {
			return res.status(200).json(await new ExerciseService(client).search(search, muscleGroup));
		} catch (error) {
			return next(error);
		}
	});
};

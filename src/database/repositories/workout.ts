import { Refined, requiredNumber } from '@/lib/schemas';
import z from 'zod';
import { Equipment, MuscleGroup, WeightUnit } from '../generated/enums';

export class ExerciseRepository {
	static muscleGroup = [
		'CHEST',
		'BACK',
		'SHOULDERS',
		'BICEPS',
		'TRICEPS',
		'LEGS',
		'GLUTES',
		'CORE',
		'FULL_BODY'
	] satisfies MuscleGroup[];

	static equipment = ['BARBELL', 'DUMBBELL', 'MACHINE', 'CABLE', 'BODYWEIGHT', 'KETTLEBELL', 'BAND'] satisfies Equipment[];
}

export class WorkoutSessionRepository {
	static create() {
		return z.object({
			date: z.iso.datetime(),
			startedAt: z.iso.datetime().nullish()
		});
	}

	static update() {
		return Refined({
			endedAt: z.iso.datetime().optional(),
			notes: z.string().optional()
		});
	}
}

export class WorkoutSessionExerciseRepository {
	static create() {
		return z.object({ exerciseId: z.uuid() });
	}
}

export class WorkoutSetRepository {
	static weightUnit = ['KILOGRAM', 'POUND'] satisfies WeightUnit[];

	static create() {
		return z.object({
			reps: requiredNumber,
			weight: z.number().positive(),
			weightUnit: z.enum(WorkoutSetRepository.weightUnit)
		});
	}

	static update() {
		return Refined({
			reps: z.number().min(0).optional(),
			weight: z.number().positive().optional(),
			weightUnit: z.enum(WorkoutSetRepository.weightUnit).optional()
		});
	}
}

export type WorkoutSessionCreatePayload = z.infer<ReturnType<typeof WorkoutSessionRepository.create>>;
export type WorkoutSessionUpdatePayload = z.infer<ReturnType<typeof WorkoutSessionRepository.update>>;
export type WorkoutSessionExerciseCreatePayload = z.infer<ReturnType<typeof WorkoutSessionExerciseRepository.create>>;
export type WorkoutSetCreatePayload = z.infer<ReturnType<typeof WorkoutSetRepository.create>>;
export type WorkoutSetUpdatePayload = z.infer<ReturnType<typeof WorkoutSetRepository.update>>;

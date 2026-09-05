import { client as defaultClient, Client, Prisma } from '@/database';
import {
	WorkoutSessionCreatePayload,
	WorkoutSessionExerciseCreatePayload,
	WorkoutSessionExerciseRepository,
	WorkoutSessionRepository,
	WorkoutSessionUpdatePayload,
	WorkoutSetCreatePayload,
	WorkoutSetRepository,
	WorkoutSetUpdatePayload
} from '@/database/repositories/workout';
import { validateSchema } from '@/lib/utils';

export class WorkoutService {
	constructor(private readonly client: Client = defaultClient) {}

	private include = {
		exercises: { include: { exercise: true, sets: true }, orderBy: { order: 'asc' } }
	} satisfies Prisma.WorkoutSessionInclude;

	async createSession(customerId: string, payload: WorkoutSessionCreatePayload) {
		validateSchema(WorkoutSessionRepository.create(), payload);
		return await this.client.workoutSession.create({
			data: {
				customerId,
				date: new Date(payload.date),
				startedAt: payload.startedAt ? new Date(payload.startedAt) : new Date()
			},
			include: this.include
		});
	}

	async listSessions(customerId: string, date?: string) {
		return await this.client.workoutSession.findMany({
			where: { customerId, ...(date ? { date: new Date(date) } : {}) },
			include: this.include,
			orderBy: { date: 'desc' }
		});
	}

	async getSession(customerId: string, sessionId: string) {
		const session = await this.client.workoutSession.findFirst({ where: { id: sessionId, customerId }, include: this.include });
		if (!session) throw new Error('Session not found');
		return session;
	}

	async updateSession(customerId: string, sessionId: string, payload: WorkoutSessionUpdatePayload) {
		validateSchema(WorkoutSessionRepository.update(), payload);
		await this.assertSessionOwnership(customerId, sessionId);
		return await this.client.workoutSession.update({
			where: { id: sessionId },
			data: payload as Prisma.WorkoutSessionUpdateInput,
			include: this.include
		});
	}

	async deleteSession(customerId: string, sessionId: string) {
		await this.assertSessionOwnership(customerId, sessionId);
		return await this.client.workoutSession.delete({ where: { id: sessionId } });
	}

	async addExercise(customerId: string, sessionId: string, payload: WorkoutSessionExerciseCreatePayload) {
		validateSchema(WorkoutSessionExerciseRepository.create(), payload);
		await this.assertSessionOwnership(customerId, sessionId);
		const order = await this.client.workoutSessionExercise.count({ where: { sessionId } });
		return await this.client.workoutSessionExercise.create({
			data: { sessionId, exerciseId: payload.exerciseId, order },
			include: { exercise: true, sets: true }
		});
	}

	async removeExercise(customerId: string, sessionExerciseId: string) {
		await this.assertSessionExerciseOwnership(customerId, sessionExerciseId);
		return await this.client.workoutSessionExercise.delete({ where: { id: sessionExerciseId } });
	}

	async addSet(customerId: string, sessionExerciseId: string, payload: WorkoutSetCreatePayload) {
		validateSchema(WorkoutSetRepository.create(), payload);
		await this.assertSessionExerciseOwnership(customerId, sessionExerciseId);
		const order = await this.client.workoutSet.count({ where: { sessionExerciseId } });
		return await this.client.workoutSet.create({ data: { ...payload, sessionExerciseId, order } });
	}

	async updateSet(customerId: string, setId: string, payload: WorkoutSetUpdatePayload) {
		validateSchema(WorkoutSetRepository.update(), payload);
		await this.assertSetOwnership(customerId, setId);
		return await this.client.workoutSet.update({ where: { id: setId }, data: payload as Prisma.WorkoutSetUpdateInput });
	}

	async removeSet(customerId: string, setId: string) {
		await this.assertSetOwnership(customerId, setId);
		return await this.client.workoutSet.delete({ where: { id: setId } });
	}

	async getProgress(customerId: string, exerciseId: string, range: '30d' | '90d' | 'all') {
		const since = range === 'all' ? undefined : new Date(Date.now() - (range === '90d' ? 90 : 30) * 24 * 60 * 60 * 1000);

		const sessions = await this.client.workoutSession.findMany({
			where: {
				customerId,
				...(since ? { date: { gte: since } } : {}),
				exercises: { some: { exerciseId } }
			},
			include: { exercises: { where: { exerciseId }, include: { sets: true } } },
			orderBy: { date: 'asc' }
		});

		let bestWeight = 0;
		let bestReps = 0;

		const volumeTrend = sessions.map((session) => {
			const sets = session.exercises.flatMap((sessionExercise) => sessionExercise.sets);
			const volume = sets.reduce((sum, set) => sum + set.reps * set.weight, 0);

			for (const set of sets) {
				if (set.weight > bestWeight) bestWeight = set.weight;
				if (set.reps > bestReps) bestReps = set.reps;
			}

			return { date: session.date, volume };
		});

		return { bestWeight, bestReps, volumeTrend };
	}

	private async assertSessionOwnership(customerId: string, sessionId: string) {
		const session = await this.client.workoutSession.findFirst({ where: { id: sessionId, customerId } });
		if (!session) throw new Error('Session not found');
	}

	private async assertSessionExerciseOwnership(customerId: string, sessionExerciseId: string) {
		const sessionExercise = await this.client.workoutSessionExercise.findFirst({
			where: { id: sessionExerciseId, session: { customerId } }
		});
		if (!sessionExercise) throw new Error('Session exercise not found');
	}

	private async assertSetOwnership(customerId: string, setId: string) {
		const set = await this.client.workoutSet.findFirst({
			where: { id: setId, sessionExercise: { session: { customerId } } }
		});
		if (!set) throw new Error('Set not found');
	}
}

import { Client, client as defaultClient, Prisma } from '@/database';
import { MuscleGroup } from '@/database/generated/enums';

export class ExerciseService {
	constructor(private readonly client: Client = defaultClient) {}

	async search(search?: string, muscleGroup?: MuscleGroup) {
		const where: Prisma.ExerciseWhereInput = {
			...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
			...(muscleGroup ? { muscleGroup } : {})
		};
		return await this.client.exercise.findMany({ where, orderBy: { name: 'asc' } });
	}
}

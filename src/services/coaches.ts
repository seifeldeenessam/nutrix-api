import { Client, Prisma } from '@/database';
import { UserService } from './users';

export class CoachService {
	constructor(private readonly client: Client) {}

	private include = { user: true } satisfies Prisma.CoachInclude;

	async list(where: Prisma.CoachWhereInput) {
		return await this.client.coach.findMany({ where, include: this.include });
	}

	async find(where: Prisma.CoachWhereUniqueInput) {
		return await this.client.coach.findUnique({ where, include: this.include });
	}

	async create(userId: string) {
		const user = await new UserService(this.client).find({ id: userId });
		if (!user) throw new Error('User not found');

		const coach = await this.find({ userId });
		if (coach) throw new Error('User is already registered as a coach');

		return await this.client.coach.create({ data: { user: { connect: { id: user.id } } } });
	}
}

import { Client, Prisma } from '@/database';
import { UserService } from './users';

export class GymService {
	constructor(private readonly client: Client) {}

	private include = { user: true } satisfies Prisma.GymInclude;

	async list(where: Prisma.GymWhereInput) {
		return await this.client.gym.findMany({ where, include: this.include });
	}

	async find(where: Prisma.GymWhereUniqueInput) {
		return await this.client.gym.findUnique({ where, include: this.include });
	}

	async create(userId: string) {
		const user = await new UserService(this.client).find({ id: userId });
		if (!user) throw new Error('User not found');

		const gym = await this.find({ userId });
		if (gym) throw new Error('User is already registered as a gym');

		return await this.client.gym.create({ data: { user: { connect: { id: user.id } } } });
	}
}

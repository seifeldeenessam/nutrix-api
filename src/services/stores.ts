import { Client, Prisma } from '@/database';
import { UserService } from './users';

export class StoreService {
	constructor(private readonly client: Client) {}

	private include = { user: true } satisfies Prisma.StoreInclude;

	async list(where: Prisma.StoreWhereInput) {
		return await this.client.store.findMany({ where, include: this.include });
	}

	async find(where: Prisma.StoreWhereUniqueInput) {
		return await this.client.store.findUnique({ where, include: this.include });
	}

	async create(userId: string) {
		const user = await new UserService(this.client).find({ id: userId });
		if (!user) throw new Error('User not found');

		const store = await this.find({ userId });
		if (store) throw new Error('User is already registered as a store');

		return await this.client.store.create({ data: { user: { connect: { id: user.id } } } });
	}
}

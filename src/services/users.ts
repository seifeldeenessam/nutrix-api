import { Client, Prisma } from '@/database';
import { UserCreatePayload, UserRepository, UserUpdatePayload } from '@/database/repositories/user';
import { validateSchema } from '@/lib/utils';

export class UserService {
	constructor(private readonly client: Client) {}

	private include = { admin: true, customer: true, gym: true, coach: true, store: true } satisfies Prisma.UserInclude;

	async list(where: Prisma.UserWhereInput) {
		return await this.client.user.findMany({ where, include: this.include });
	}

	async find(where: Prisma.UserWhereInput) {
		return await this.client.user.findFirst({ where, include: this.include });
	}

	async create(payload: UserCreatePayload) {
		validateSchema(UserRepository.create(), payload);

		const exists = await this.find({ email: payload.email });
		if (exists) throw new Error('A user with this email already exists');

		const data = {
			name: payload.name,
			email: payload.email,
			username: payload.username
		} as Prisma.UserCreateInput;

		return await this.client.user.create({ data, include: this.include });
	}

	async update(id: string, payload: UserUpdatePayload) {
		validateSchema(UserRepository.update(), payload);

		const user = await this.find({ id });
		if (!user) throw new Error('User not found');

		const updateData = {} as Prisma.UserUpdateInput;

		if (payload.name) {
			updateData.name = payload.name;
		}

		if (payload.username) {
			const existingUser = await this.find({ username: payload.username });
			if (existingUser) throw new Error('Username already exists');

			updateData.username = payload.username;
		}

		if (payload.avatar) {
			updateData.avatar = payload.avatar;
		}

		if (Object.keys(updateData).length > 0) {
			return await this.client.user.update({ where: { id }, data: updateData });
		}

		return user;
	}

	async delete(id: string) {
		const user = await this.find({ id });
		if (!user) throw new Error('User not found');

		return await this.client.user.delete({ where: { id } });
	}
}

import { Client, Prisma, PrismaClient } from '@/database';
import { CustomerCreatePayload, CustomerRepository } from '@/database/repositories/customer';
import { calculateNutritionGoal } from '@/lib/nutrition-goal';
import { validateSchema } from '@/lib/utils';
import { UserService } from './users';

export class CustomerService {
	constructor(private readonly client: Client) {}

	private include = { user: true } satisfies Prisma.CustomerInclude;

	async list(where: Prisma.CustomerWhereInput) {
		return await this.client.customer.findMany({ where, include: this.include });
	}

	async find(where: Prisma.CustomerWhereUniqueInput) {
		return await this.client.customer.findUnique({ where, include: this.include });
	}

	async create(payload: CustomerCreatePayload) {
		validateSchema(CustomerRepository.create(), payload);

		const user = await new UserService(this.client).find({ id: payload.user.id });
		if (!user) throw new Error('User not found');

		const customer = await this.find({ userId: payload.user.id });
		if (customer) throw new Error('User is already registered as a customer');

		const goal = calculateNutritionGoal({
			weight: payload.customer.weight,
			height: payload.customer.height,
			birthdate: new Date(payload.customer.birthdate),
			gender: payload.customer.gender,
			activityLevel: payload.customer.activityLevel,
			goalKind: payload.physique.kind
		});

		return await (this.client as PrismaClient).$transaction(async (tx) => {
			const customer = await tx.customer.create({ data: { ...payload.customer, userId: payload.user.id } });

			await tx.user.update({ where: { id: payload.user.id }, data: { name: payload.user.name } });
			await tx.nutrition.create({ data: { customer: { connect: { id: customer.id } }, goal: { create: goal } } });
			await tx.physique.create({ data: { customer: { connect: { id: customer.id } }, goal: { create: payload.physique } } });

			return customer;
		});
	}
}

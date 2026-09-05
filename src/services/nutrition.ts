import { client as defaultClient, Client, Prisma } from '@/database';
import { NutritionGoalRepository, NutritionGoalUpdatePayload } from '@/database/repositories/nutrition';
import { searchFood } from '@/lib/edamam';
import { calculateNutritionGoal } from '@/lib/nutrition-goal';
import { validateSchema } from '@/lib/utils';

export class NutritionService {
	constructor(private readonly client: Client = defaultClient) {}

	async searchFood(query: string) {
		if (!query || !query.trim()) throw new Error('Query cannot be empty');
		return await searchFood(query.trim());
	}

	async findGoal(customerId: string) {
		const nutrition = await this.client.nutrition.findUnique({ where: { customerId }, include: { goal: true } });
		if (!nutrition?.goal) throw new Error('Nutrition goal not found');
		return nutrition.goal;
	}

	async updateGoal(customerId: string, payload: NutritionGoalUpdatePayload) {
		validateSchema(NutritionGoalRepository.update(), payload);
		const goal = await this.findGoal(customerId);
		return await this.client.nutritionGoal.update({ where: { id: goal.id }, data: payload as Prisma.NutritionGoalUpdateInput });
	}

	async recalculateGoal(customerId: string) {
		const customer = await this.client.customer.findUnique({
			where: { id: customerId },
			include: { physique: { include: { goal: true } } }
		});
		if (!customer?.physique?.goal) throw new Error('Customer physique goal not found');

		const values = calculateNutritionGoal({
			weight: customer.weight,
			height: customer.height,
			birthdate: customer.birthdate,
			gender: customer.gender,
			activityLevel: customer.activityLevel,
			goalKind: customer.physique.goal.kind
		});

		const goal = await this.findGoal(customerId);
		return await this.client.nutritionGoal.update({ where: { id: goal.id }, data: values });
	}
}

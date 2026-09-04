import z from 'zod';
import { CustomerActivityLevel, CustomerGender } from '../generated/enums';
import { PhysiqueGoalRepository } from './physique';

export class CustomerRepository {
	static gender = ['MALE', 'FEMALE'] satisfies CustomerGender[];

	static activityLevel = ['SEDENTARY', 'LIGHTLY_ACTIVE', 'MODERATELY_ACTIVE', 'VERY_ACTIVE'] satisfies CustomerActivityLevel[];

	static get() {
		return z.object({
			id: z.uuid(),
			height: z.float32(),
			weight: z.float32(),
			bmi: z.float32(),
			birthdate: z.iso.datetime(),
			gender: z.enum(CustomerRepository.gender),
			activityLevel: z.enum(CustomerRepository.activityLevel),
			latitude: z.float32(),
			longitude: z.float32(),
			userId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}

	static create() {
		return z.object({
			customer: z.object({
				height: z.float32(),
				weight: z.float32(),
				bmi: z.float32(),
				birthdate: z.iso.datetime(),
				gender: z.enum(CustomerRepository.gender),
				activityLevel: z.enum(CustomerRepository.activityLevel),
				latitude: z.float32().nullable(),
				longitude: z.float32().nullable(),
				userId: z.uuid()
			}),
			nutrition: z.object({
				targetCalories: z.float32(),
				targetProtein: z.float32(),
				targetFats: z.float32(),
				targetCarbohydrates: z.float32()
			}),
			physique: z.object({
				kind: z.enum(PhysiqueGoalRepository.kind),
				targetWeight: z.float32()
			})
		});
	}
}

export type Customer = z.infer<ReturnType<typeof CustomerRepository.get>>;
export type CustomerGenderEnum = (typeof CustomerRepository.gender)[number];
export type CustomerActivityLevelEnum = (typeof CustomerRepository.activityLevel)[number];
export type CustomerCreatePayload = z.infer<ReturnType<typeof CustomerRepository.create>>;

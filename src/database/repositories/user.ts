import z from 'zod';
import { UserRole } from '../generated/enums';
import { AdminRepository } from './admin';
import { CoachRepository } from './coach';
import { CustomerRepository } from './customer';
import { GymRepository } from './gym';
import { StoreRepository } from './store';

export class UserRepository {
	static role = ['ADMIN', 'CUSTOMER', 'GYM', 'COACH', 'STORE'] satisfies UserRole[];

	static get() {
		return z.object({
			id: z.uuid(),
			name: z.string(),
			email: z.email(),
			username: z.string(),
			role: z.enum(UserRepository.role),
			avatar: z.url().nullable(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime(),
			admin: AdminRepository.get().nullable(),
			customer: CustomerRepository.get().nullable(),
			gym: GymRepository.get().nullable(),
			coach: CoachRepository.get().nullable(),
			store: StoreRepository.get().nullable()
		});
	}

	static create() {
		return z.object({
			name: z.string(),
			email: z.email(),
			username: z.string()
		});
	}

	static update() {
		return z.object({
			name: z.string().optional(),
			username: z.string().optional(),
			avatar: z.url().optional()
		});
	}
}

export type User = z.infer<ReturnType<typeof UserRepository.get>>;
export type UserCreatePayload = z.infer<ReturnType<typeof UserRepository.create>>;
export type UserUpdatePayload = z.infer<ReturnType<typeof UserRepository.update>>;

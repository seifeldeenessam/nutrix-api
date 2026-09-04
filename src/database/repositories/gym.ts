import z from 'zod';

export class GymRepository {
	static get() {
		return z.object({
			id: z.uuid(),
			userId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}

	static create() {
		return z.object({
			userId: z.uuid()
		});
	}
}

export type Gym = z.infer<ReturnType<typeof GymRepository.get>>;
export type GymCreatePayload = z.infer<ReturnType<typeof GymRepository.create>>;

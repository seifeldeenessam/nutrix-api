import z from 'zod';

export class CoachRepository {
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

export type Coach = z.infer<ReturnType<typeof CoachRepository.get>>;
export type CoachCreatePayload = z.infer<ReturnType<typeof CoachRepository.create>>;

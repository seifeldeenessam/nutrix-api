import z from 'zod';

export class StoreRepository {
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

export type Store = z.infer<ReturnType<typeof StoreRepository.get>>;
export type StoreCreatePayload = z.infer<ReturnType<typeof StoreRepository.create>>;

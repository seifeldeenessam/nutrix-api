import z from 'zod';

export class VerificationRepository {
	static get() {
		return z.object({
			id: z.uuid(),
			token: z.jwt(),
			expiresAt: z.iso.datetime(),
			userId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}

	static create() {
		return z.object({
			email: z.email()
		});
	}
}

export type Verification = z.infer<ReturnType<typeof VerificationRepository.get>>;
export type VerificationCreatePayload = z.infer<ReturnType<typeof VerificationRepository.create>>;

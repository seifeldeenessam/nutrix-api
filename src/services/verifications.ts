import { generateToken } from '@/lib/utils';
import { Client, Prisma } from '@/database';
import { VerificationCreatePayload, VerificationRepository } from '@/database/repositories/verification';
import { validateSchema } from '@/lib/utils';

export class VerificationService {
	constructor(private readonly client: Client) {}

	private generateVerificationCode() {
		if (process.env['NODE_ENV'] === 'production') {
			return Math.floor(100000 + Math.random() * 900000).toString();
		} else {
			return '123456';
		}
	}

	async find(where: Prisma.VerificationWhereInput) {
		return await this.client.verification.findFirst({ where });
	}

	async sendVerificationCode() {
		// TODO: Send verification code via email in production
	}

	async create(payload: VerificationCreatePayload) {
		validateSchema(VerificationRepository.create(), payload);

		const verificationCode = this.generateVerificationCode();
		const data = {
			token: generateToken({ ...payload, verificationCode }, { expiresIn: '5m' }),
			expiresAt: new Date(Date.now() + 300_000)
		} as Prisma.VerificationCreateInput;

		return await this.client.verification.create({ data, select: { id: true } });
	}

	async delete(id: string) {
		const verification = await this.find({ id });
		if (!verification) throw new Error('Verification not found');

		return await this.client.verification.delete({ where: { id } });
	}
}

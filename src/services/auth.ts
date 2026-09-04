import { generateToken, verifyToken } from '@/lib/utils';
import { Client } from '@/database';
import { AuthRepository, AuthTokenPayload, InitiatePayload, RefreshPayload, Session, VerifyPayload } from '@/database/repositories/auth';
import { User } from '@/database/repositories/user';
import { validateSchema } from '@/lib/utils';
import { UserService } from './users';
import { VerificationService } from './verifications';

export class AuthService {
	constructor(private readonly client: Client) {}

	private createSession(user: Pick<User, 'id' | 'role'>) {
		const access = generateToken(user, { expiresIn: '1d' });
		const refresh = generateToken(user, { expiresIn: '30d' });

		return { access, refresh } satisfies Pick<Session, 'access' | 'refresh'>;
	}

	private generateUsername() {
		return `user_${Date.now()}`;
	}

	async initiate(payload: InitiatePayload) {
		validateSchema(AuthRepository.initiate(), payload);

		const verification = await new VerificationService(this.client).create({ email: payload.email });

		return { verificationId: verification.id };
	}

	async verify(payload: VerifyPayload) {
		validateSchema(AuthRepository.verify(), payload);

		const verification = await this.client.verification.findUnique({ where: { id: payload.verificationId } });
		if (!verification) throw new Error('Verification not found');
		if (verification.expiresAt < new Date()) throw new Error('Verification expired');

		const tokenPayload = verifyToken(verification.token);
		validateSchema(AuthRepository.verificationToken(), tokenPayload);

		if (tokenPayload.data.email !== payload.email || tokenPayload.data.verificationCode !== payload.verificationCode) {
			throw new Error('Invalid credentials');
		}

		await this.client.verification.delete({ where: { id: payload.verificationId } });

		const user = await new UserService(this.client).find({ email: payload.email });

		if (!user) {
			const username = this.generateUsername();
			const newUser = await new UserService(this.client).create({ name: payload.name || 'Nutrix User', email: payload.email, username });
			const session = this.createSession({ id: newUser.id, role: newUser.role });

			return { ...session, user: newUser };
		} else {
			const session = this.createSession({ id: user.id, role: user.role });

			return { ...session, user };
		}
	}

	async refresh(payload: RefreshPayload) {
		validateSchema(AuthRepository.refresh(), payload);

		const decoded = verifyToken(payload.refresh) as AuthTokenPayload;
		if (!decoded) throw new Error('Invalid token');

		const user = await new UserService(this.client).find({ id: decoded.data.id, role: decoded.data.role });
		if (!user) throw Error('Invalid credentials');

		return { access: generateToken(user, { expiresIn: '1d' }) };
	}
}

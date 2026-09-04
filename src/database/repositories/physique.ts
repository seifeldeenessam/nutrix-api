import { DecimalSchema } from '@/lib/schemas';
import z from 'zod';
import { PhysiqueGoalKind } from '../generated/enums';

export class PhysiqueRepository {
	static get() {
		return z.object({
			id: z.uuid(),
			customerId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}
}

export class PhysiqueGoalRepository {
	static kind = ['LOSE_WEIGHT', 'GAIN_WEIGHT', 'MAINTAIN_WEIGHT', 'IMPROVE_ENDURANCE'] satisfies PhysiqueGoalKind[];

	static get() {
		return z.object({
			id: z.uuid(),
			kind: z.enum(PhysiqueGoalRepository.kind),
			targetWeight: DecimalSchema,
			targetBodyFatPercentage: DecimalSchema,
			targetWaistCircumference: DecimalSchema,
			physiqueId: z.uuid(),
			createdAt: z.iso.datetime(),
			updatedAt: z.iso.datetime()
		});
	}
}

export type Physique = z.infer<ReturnType<typeof PhysiqueRepository.get>>;
export type PhysiqueGoal = z.infer<ReturnType<typeof PhysiqueGoalRepository.get>>;
export type PhysiqueGoalKindEnum = (typeof PhysiqueGoalRepository.kind)[number];

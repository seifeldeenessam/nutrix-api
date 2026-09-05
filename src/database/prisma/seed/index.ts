import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/client';
import { Equipment, MuscleGroup } from '../../generated/enums';

const adapter = new PrismaPg({ connectionString: process.env['DATABASE_URL']! });
const client = new PrismaClient({ adapter });

const EXERCISES: { name: string; muscleGroup: MuscleGroup; equipment: Equipment | null }[] = [
	{ name: 'Barbell Bench Press', muscleGroup: 'CHEST', equipment: 'BARBELL' },
	{ name: 'Incline Dumbbell Press', muscleGroup: 'CHEST', equipment: 'DUMBBELL' },
	{ name: 'Cable Fly', muscleGroup: 'CHEST', equipment: 'CABLE' },
	{ name: 'Push-Up', muscleGroup: 'CHEST', equipment: 'BODYWEIGHT' },
	{ name: 'Deadlift', muscleGroup: 'BACK', equipment: 'BARBELL' },
	{ name: 'Barbell Row', muscleGroup: 'BACK', equipment: 'BARBELL' },
	{ name: 'Lat Pulldown', muscleGroup: 'BACK', equipment: 'CABLE' },
	{ name: 'Pull-Up', muscleGroup: 'BACK', equipment: 'BODYWEIGHT' },
	{ name: 'Overhead Press', muscleGroup: 'SHOULDERS', equipment: 'BARBELL' },
	{ name: 'Dumbbell Lateral Raise', muscleGroup: 'SHOULDERS', equipment: 'DUMBBELL' },
	{ name: 'Face Pull', muscleGroup: 'SHOULDERS', equipment: 'CABLE' },
	{ name: 'Barbell Curl', muscleGroup: 'BICEPS', equipment: 'BARBELL' },
	{ name: 'Dumbbell Hammer Curl', muscleGroup: 'BICEPS', equipment: 'DUMBBELL' },
	{ name: 'Cable Triceps Pushdown', muscleGroup: 'TRICEPS', equipment: 'CABLE' },
	{ name: 'Skull Crusher', muscleGroup: 'TRICEPS', equipment: 'BARBELL' },
	{ name: 'Barbell Back Squat', muscleGroup: 'LEGS', equipment: 'BARBELL' },
	{ name: 'Leg Press', muscleGroup: 'LEGS', equipment: 'MACHINE' },
	{ name: 'Walking Lunge', muscleGroup: 'LEGS', equipment: 'DUMBBELL' },
	{ name: 'Leg Extension', muscleGroup: 'LEGS', equipment: 'MACHINE' },
	{ name: 'Hip Thrust', muscleGroup: 'GLUTES', equipment: 'BARBELL' },
	{ name: 'Kettlebell Swing', muscleGroup: 'GLUTES', equipment: 'KETTLEBELL' },
	{ name: 'Plank', muscleGroup: 'CORE', equipment: 'BODYWEIGHT' },
	{ name: 'Cable Woodchopper', muscleGroup: 'CORE', equipment: 'CABLE' },
	{ name: 'Band Pull-Apart', muscleGroup: 'FULL_BODY', equipment: 'BAND' },
	{ name: 'Burpee', muscleGroup: 'FULL_BODY', equipment: 'BODYWEIGHT' }
];

async function main() {
	for (const exercise of EXERCISES) {
		const existing = await client.exercise.findFirst({ where: { name: exercise.name } });
		if (existing) continue;
		await client.exercise.create({ data: exercise });
	}
}

main()
	.then(async () => {
		await client.$disconnect();
	})
	.catch(async (e) => {
		console.error(e);
		await client.$disconnect();
		process.exit(1);
	});

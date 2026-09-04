import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/client';

const adapter = new PrismaPg({ connectionString: process.env['DATABASE_URL']! });
const client = new PrismaClient({ adapter });

async function main() {}

main()
	.then(async () => {
		await client.$disconnect();
	})
	.catch(async (e) => {
		console.error(e);
		await client.$disconnect();
		process.exit(1);
	});

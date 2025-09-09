import 'dotenv/config';
import { z } from 'zod';

const Env = z.object({
	DATABASE_URL: z.string(),
	JWT_SECRET: z.string().min(16),
	JWT_REFRESH_SECRET: z.string().min(16),
	PORT: z.coerce.number().default(4000),
	NODE_ENV: z
		.enum(['development', 'test', 'production'])
		.default('development'),
});

export const env = Env.parse(process.env);

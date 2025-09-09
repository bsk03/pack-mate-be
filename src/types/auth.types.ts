import { z } from 'zod';

export const RegisterDto = z.object({
	email: z.string().email(),
	password: z.string().min(8),
	confirmPassword: z.string().min(8),
});

export const LoginDto = z.object({
	email: z.string().email(),
	password: z.string().min(8),
});

export type RegisterDto = z.infer<typeof RegisterDto>;

export type LoginDto = z.infer<typeof LoginDto>;

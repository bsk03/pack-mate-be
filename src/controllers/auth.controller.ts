import { db } from '../db';
import { users, refreshTokens } from '../db/schema';
import { eq, and, gt, lt } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

export async function createUser(email: string, password: string) {
	try {
		console.log('createUser');
		const hash = await bcrypt.hash(password, 12);
		console.log('hash');
		const [row] = await db
			.insert(users)
			.values({ email, passwordHash: hash })
			.returning();
		return row;
	} catch (e) {
		console.log('error', e);
		throw e;
	}
}

export async function verifyUser(email: string, password: string) {
	const [row] = await db
		.select()
		.from(users)
		.where(eq(users.email, email))
		.limit(1);
	if (!row) return null;
	const ok = await bcrypt.compare(password, row.passwordHash);
	return ok ? row : null;
}

export async function createRefreshToken(userId: number) {
	const token = randomBytes(32).toString('hex');
	const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

	await db.insert(refreshTokens).values({
		userId,
		token,
		expiresAt,
	});

	return token;
}

export async function validateRefreshToken(token: string) {
	const [refreshToken] = await db
		.select()
		.from(refreshTokens)
		.where(
			and(
				eq(refreshTokens.token, token),
				eq(refreshTokens.isRevoked, false),
				gt(refreshTokens.expiresAt, new Date()) // Token is still valid if expiresAt > current time
			)
		)
		.limit(1);

	if (!refreshToken) return null;

	// Get user info
	const [user] = await db
		.select()
		.from(users)
		.where(eq(users.id, refreshToken.userId))
		.limit(1);

	return user;
}

export async function revokeRefreshToken(token: string) {
	await db
		.update(refreshTokens)
		.set({ isRevoked: true })
		.where(eq(refreshTokens.token, token));
}

export async function revokeAllUserTokens(userId: number) {
	await db
		.update(refreshTokens)
		.set({ isRevoked: true })
		.where(eq(refreshTokens.userId, userId));
}

export async function cleanupExpiredTokens() {
	await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, new Date()));
}

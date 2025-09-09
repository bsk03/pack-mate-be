import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

export const getUserById = async (id: number) => {
	const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
	if (!row) return null;
	return row;
};


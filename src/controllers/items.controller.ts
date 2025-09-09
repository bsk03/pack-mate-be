import { eq, sql, and, isNull } from 'drizzle-orm';
import { db } from '../db';
import { item } from '../db/schema';
import { ItemsSearchParams } from '../types/items.types';

export const getItems = async (req: any) => {
	const { drizzleFilters } = req;
	const { whereClause, orderBy, pagination } = drizzleFilters;

	try {
		const rows = await db
			.select()
			.from(item)
			.where(whereClause)
			.orderBy(orderBy)
			.limit(pagination.limit)
			.offset(pagination.offset);

		const countResult = await db
			.select({ count: sql<number>`count(*)` })
			.from(item)
			.where(whereClause);

		const count = countResult[0]?.count || 0;

		return {
			pagination: {
				total: count,
				page: pagination.page,
				limit: pagination.limit,
				totalPages: Math.ceil(count / pagination.limit),
			},
			items: rows,
		};
	} catch (error) {
		console.error(error);
		throw error;
	}
};

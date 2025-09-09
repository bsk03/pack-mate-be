import { db } from '../db';
import { CreateTripRequest, TripSearchParams } from '../types/trip.types';
import { itemTrip, trip, trip as tripTable } from '../db/schema';
import { eq, or, like, sql, and, desc, asc } from 'drizzle-orm';

export const createTrip = async (trip: CreateTripRequest, userId: number) => {
	try {
		const { dateStart, dateEnd } = trip;
		const dateStartParsed = new Date(dateStart);
		const dateEndParsed = new Date(dateEnd);
		console.log(dateStartParsed, dateEndParsed);

		const items = trip.items?.map((item) => ({
			itemId: item.itemId,
			quantity: item.quantity,
		}));

		const [row] = await db
			.insert(tripTable)
			.values({
				...trip,
				dateStart: dateStartParsed,
				dateEnd: dateEndParsed,
				userId: userId,
			})
			.returning();

		console.log(items);
		if (items && items.length > 0) {
			const tripItems = items.map((item) => ({
				itemId: item.itemId,
				quantity: item.quantity,
				tripId: row.id,
			}));

			await db.insert(itemTrip).values(tripItems).returning();
		}
		const [readTrip] = await db
			.select()
			.from(tripTable)
			.where(eq(tripTable.id, row.id));

		return readTrip;
	} catch (e) {
		console.log(e);
		throw e;
	}
};

export const getTrips = async (req: any, userId: number) => {
	const { drizzleFilters } = req;
	const { whereClause, orderBy, pagination } = drizzleFilters;

	try {
		// Build where conditions
		const whereConditions = [eq(tripTable.userId, userId)];
		if (whereClause) {
			whereConditions.push(whereClause);
		}

		const rows = await db.query.trip.findMany({
			where: and(...whereConditions),
			with: {
				trip_items: {
					with: {
						item: true,
					},
				},
			},
			orderBy: [orderBy],
			limit: pagination.limit,
			offset: pagination.offset,
		});

		const countResult = await db
			.select({ count: sql<number>`count(*)` })
			.from(tripTable)
			.where(and(...whereConditions));

		const count = countResult[0]?.count || 0;

		return {
			pagination: {
				total: count,
				page: pagination.page,
				limit: pagination.limit,
				totalPages: Math.ceil(count / pagination.limit),
			},
			trips: rows,
		};
	} catch (error) {
		console.error(error);
		throw error;
	}
};

export const getTotalTrips = async (userId: number) => {
	const rows = await db
		.select()
		.from(tripTable)
		.where(eq(tripTable.userId, userId));
	return rows;
};

export const getTripById = async (id: string, userId: number) => {
	const row = await db.query.trip.findFirst({
		where: and(eq(tripTable.id, id), eq(tripTable.userId, userId)),
		with: {
			trip_items: {
				with: {
					item: true,
				},
			},
		},
	});
	console.log('row', JSON.stringify(row, null, 2));
	return row;
};

export const addItemToTrip = async (
	tripId: string,
	itemId: string,
	userId: number,
	quantity: number = 1,
	notes?: string
) => {
	// First verify the trip belongs to the user
	const trip = await db.query.trip.findFirst({
		where: and(eq(tripTable.id, tripId), eq(tripTable.userId, userId)),
	});

	if (!trip) {
		throw new Error('Trip not found or access denied');
	}

	// Check if item already exists in trip
	const existingItem = await db.query.itemTrip.findFirst({
		where: and(eq(itemTrip.itemId, itemId), eq(itemTrip.tripId, tripId)),
	});

	if (existingItem) {
		// Update quantity if item already exists
		const [updatedItem] = await db
			.update(itemTrip)
			.set({
				quantity: existingItem.quantity + quantity,
				notes: notes || existingItem.notes,
				updatedAt: new Date(),
			})
			.where(eq(itemTrip.id, existingItem.id))
			.returning();
		return updatedItem;
	}

	// Add new item to trip
	const [newItem] = await db
		.insert(itemTrip)
		.values({
			tripId,
			itemId,
			quantity,
			notes,
		})
		.returning();

	return newItem;
};

export const removeItemFromTrip = async (
	tripId: string,
	itemId: string,
	userId: number
) => {
	// First verify the trip belongs to the user
	const trip = await db.query.trip.findFirst({
		where: and(eq(tripTable.id, tripId), eq(tripTable.userId, userId)),
	});

	if (!trip) {
		throw new Error('Trip not found or access denied');
	}

	// Remove the item from trip
	const [removedItem] = await db
		.delete(itemTrip)
		.where(and(eq(itemTrip.itemId, itemId), eq(itemTrip.tripId, tripId)))
		.returning();

	return removedItem;
};

export const updateTripItem = async (
	tripId: string,
	itemId: string,
	updates: {
		quantity?: number;
		isPackedForTrip?: boolean;
		isPackedBack?: boolean;
		notes?: string;
	},
	userId: number
) => {
	try {
		// First verify the trip belongs to the user
		const trip = await db.query.trip.findFirst({
			where: and(eq(tripTable.id, tripId), eq(tripTable.userId, userId)),
		});
		console.log('1');
		if (!trip) {
			console.log('2');
			throw new Error('Trip not found or access denied');
		}
		console.log('3');

		const updateData: any = {
			...updates,
			updatedAt: new Date(),
		};
		console.log('4');
		// Set packing timestamps if packing status is being updated
		if (updates.isPackedForTrip === true) {
			updateData.packedForTripAt = new Date();
		}
		if (updates.isPackedBack === true) {
			updateData.packedBackAt = new Date();
		}
		console.log('5', itemId);
		const res = await db
			.update(itemTrip)
			.set(updateData)
			.where(eq(itemTrip.id, itemId))
			.returning();

		console.log('6', JSON.stringify(res, null, 2));
		return res[0];
	} catch (e) {
		console.log(e);
		throw e;
	}
};

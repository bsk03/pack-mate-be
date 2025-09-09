import { Router } from 'express';
import {
	CreateTripRequest,
	TripSearchParams,
	TripType,
} from '../types/trip.types';
import {
	createTrip,
	getTotalTrips,
	getTripById,
	getTrips,
	addItemToTrip,
	removeItemFromTrip,
	updateTripItem,
} from '../controllers/trip.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { createDrizzleFilterMiddleware } from '../middlewares/filters.middleware';
import {
	trip as tripTable,
	itemTrip,
	item,
	users,
	refreshTokens,
} from '../db/schema';

const r = Router();

r.get('/total', requireAuth, async (req, res) => {
	console.log('triggered');
	const userId = (req as any).user.sub;

	try {
		const trips = await getTotalTrips(userId);
		res.status(200).json({ status: 'ok', total: trips.length });
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

r.post('/create', requireAuth, async (req, res) => {
	const parsed = CreateTripRequest.safeParse(req.body);
	console.log(parsed);
	if (!parsed.success) return res.status(400).json(parsed.error.format());

	try {
		const trip = await createTrip(parsed.data, (req as any).user.sub);
		res.status(200).json({ trip });
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

r.patch('/:id/update', requireAuth, async (req, res) => {
	try {
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

r.delete('/:id/delete', requireAuth, async (req, res) => {
	try {
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

r.get(
	'/:id',
	requireAuth,
	createDrizzleFilterMiddleware(tripTable, {
		allowedFilters: [
			'id',
			'name',
			'destination',
			'description',
			'dateStart',
			'dateEnd',
			'createdAt',
		],
		relationFilters: {
			trip_items: {
				table: itemTrip,
				foreignKey: 'tripId',
				localKey: 'id',
			},
			items: {
				table: item,
				foreignKey: 'id',
				localKey: 'itemId',
			},
			user: {
				table: users,
				foreignKey: 'id',
				localKey: 'userId',
				nestedRelations: {
					refreshTokens: {
						table: refreshTokens,
						foreignKey: 'userId',
						localKey: 'id',
					},
				},
			},
		},
	}),
	async (req, res) => {
		try {
			const trip = await getTripById(req.params.id, (req as any).user.sub);
			res.status(200).json({ status: 'ok', trip });
		} catch (error) {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
);

r.get(
	'/',
	requireAuth,
	createDrizzleFilterMiddleware(tripTable, {
		allowedFilters: [
			'name',
			'destination',
			'description',
			'dateStart',
			'dateEnd',
			'createdAt',
		],
		relationFilters: {
			trip_items: {
				table: itemTrip,
				foreignKey: 'tripId',
				localKey: 'id',
			},
			items: {
				table: item,
				foreignKey: 'id',
				localKey: 'itemId',
			},
			user: {
				table: users,
				foreignKey: 'id',
				localKey: 'userId',
				nestedRelations: {
					refreshTokens: {
						table: refreshTokens,
						foreignKey: 'userId',
						localKey: 'id',
					},
				},
			},
		},
		defaultSort: 'dateStart',
	}),
	async (req, res) => {
		const userId = (req as any).user.sub;

		try {
			const trips = await getTrips(req, userId);
			res.status(200).json({ status: 'ok', result: trips });
		} catch (error) {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
);

// Trip Items Management Routes
r.post('/:tripId/items', requireAuth, async (req, res) => {
	const { tripId } = req.params;
	const { itemId, quantity, notes } = req.body;
	const userId = (req as any).user.sub;

	if (!itemId) {
		return res.status(400).json({ error: 'itemId is required' });
	}

	try {
		const tripItem = await addItemToTrip(
			tripId,
			itemId,
			userId,
			quantity || 1,
			notes
		);
		res.status(201).json({ status: 'ok', tripItem });
	} catch (error) {
		if (error instanceof Error) {
			res.status(400).json({ error: error.message });
		} else {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
});

r.delete('/:tripId/items/:itemId', requireAuth, async (req, res) => {
	const { tripId, itemId } = req.params;
	const userId = (req as any).user.sub;

	try {
		const removedItem = await removeItemFromTrip(tripId, itemId, userId);
		if (!removedItem) {
			return res.status(404).json({ error: 'Item not found in trip' });
		}
		res.status(200).json({ status: 'ok', message: 'Item removed from trip' });
	} catch (error) {
		if (error instanceof Error) {
			res.status(400).json({ error: error.message });
		} else {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
});

r.patch('/:tripId/items/:itemId', requireAuth, async (req, res) => {
	const { tripId, itemId } = req.params;
	const updates = req.body;
	const userId = (req as any).user.sub;

	try {
		const updatedItem = await updateTripItem(tripId, itemId, updates, userId);
		if (!updatedItem) {
			console.log('Item not found in trip');
			return res.status(404).json({ error: 'Item not found in trip' });
		}
		res.status(200).json({ status: 'ok', tripItem: updatedItem });
	} catch (error) {
		if (error instanceof Error) {
			res.status(400).json({ error: error.message });
		} else {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
});

export default r;

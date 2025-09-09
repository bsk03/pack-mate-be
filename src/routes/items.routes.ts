import { Router } from 'express';
import { getItems } from '../controllers/items.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { createDrizzleFilterMiddleware } from '../middlewares/filters.middleware';
import { item as itemTable } from '../db/schema';

const r = Router();

r.get(
	'/',
	requireAuth,
	createDrizzleFilterMiddleware(itemTable, {
		allowedFilters: ['name', 'category', 'createdAt'],
		defaultSort: 'createdAt',
	}),
	async (req, res) => {
		try {
			const items = await getItems(req);
			res.status(200).json({ status: 'ok', result: items });
		} catch (error) {
			res.status(500).json({ error: 'Internal server error' });
		}
	}
);

export default r;

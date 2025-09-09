import { Router } from 'express';
import { getUserById } from '../controllers/user.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const r = Router();

r.get('/me', requireAuth, async (req, res) => {
	try {
		const userId = (req as any).user.sub;
		console.log(userId);
		const user = await getUserById(userId);

		if (!user) {
			return res.status(404).json({ error: 'User not found' });
		}

		res.json({
			user: {
				id: user.id,
				email: user.email,
			},
		});
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

export default r;

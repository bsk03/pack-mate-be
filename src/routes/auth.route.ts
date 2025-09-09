import { Router } from 'express';
import { RegisterDto, LoginDto } from '../types/auth.types';

import {
	createUser,
	verifyUser,
	createRefreshToken,
	validateRefreshToken,
	revokeRefreshToken,
} from '../controllers/auth.controller';
import { signAccessToken } from '../middlewares/auth.middleware';

const r = Router();

r.post('/register', async (req, res) => {
	const parsed = RegisterDto.safeParse(req.body);
	console.log(parsed);
	if (!parsed.success) return res.status(400).json(parsed.error.format());
	try {
		const { email, password, confirmPassword } = parsed.data;
		if (password !== confirmPassword)
			return res.status(400).json({ error: 'Passwords do not match' });

		const user = await createUser(email, password);

		// Create tokens
		const accessToken = signAccessToken({ sub: user.id, email: user.email });
		const refreshToken = await createRefreshToken(user.id);

		res.status(201).json({
			user: { id: user.id, email: user.email },
			accessToken,
			refreshToken,
		});
	} catch (e: any) {
		res.status(409).json({ error: 'Email already in use' });
	}
});

r.post('/login', async (req, res) => {
	console.log('1');
	const parsed = LoginDto.safeParse(req.body);
	console.log('2');
	if (!parsed.success) return res.status(400).json(parsed.error.format());
	console.log('3');

	const user = await verifyUser(parsed.data.email, parsed.data.password);
    
	console.log('4');
	if (!user) return res.status(401).json({ error: 'Invalid credentials' });

	// Create tokens
	console.log('5');
	const accessToken = signAccessToken({ sub: user.id, email: user.email });
	const refreshToken = await createRefreshToken(user.id);

	console.log('6');
	console.log({
		user: { id: user.id, email: user.email },
		accessToken,
		refreshToken,
	});
	res.json({
		user: { id: user.id, email: user.email },
		accessToken,
		refreshToken,
	});
});

r.post('/refresh', async (req, res) => {
	const { refreshToken } = req.body;

	if (!refreshToken) {
		return res.status(400).json({ error: 'Refresh token is required' });
	}

	const user = await validateRefreshToken(refreshToken);
	if (!user) {
		return res.status(401).json({ error: 'Invalid or expired refresh token' });
	}

	// Generate new tokens
	const newAccessToken = signAccessToken({ sub: user.id, email: user.email });
	const newRefreshToken = await createRefreshToken(user.id);

	// Revoke old refresh token
	await revokeRefreshToken(refreshToken);

	res.json({
		user: { id: user.id, email: user.email },
		accessToken: newAccessToken,
		refreshToken: newRefreshToken,
	});
});

r.post('/logout', async (req, res) => {
	const { refreshToken } = req.body;

	if (refreshToken) {
		await revokeRefreshToken(refreshToken);
	}

	res.json({ message: 'Logged out successfully' });
});

export default r;

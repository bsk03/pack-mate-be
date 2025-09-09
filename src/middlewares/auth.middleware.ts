import jwt from 'jsonwebtoken';
import { env } from '../lib/env';
import { Request, Response, NextFunction } from 'express';

export type JWTPayload = { sub: number; email: string };

export const signAccessToken = (p: JWTPayload) =>
	jwt.sign(p, env.JWT_SECRET, { expiresIn: '1h' });

export const signRefreshToken = (p: JWTPayload) =>
	jwt.sign(p, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });

export const verifyAccessToken = (token: string): JWTPayload | null => {
	console.log('token', token);
	try {
		const decoded = jwt.verify(token, env.JWT_SECRET);
		console.log('decoded', decoded);
		if (
			typeof decoded === 'object' &&
			decoded &&
			'sub' in decoded &&
			'email' in decoded
		) {
			return {
				sub: (decoded as any).sub,
				email: (decoded as any).email,
			};
		}
		return null;
	} catch (e) {
		console.log('error', e);
		return null;
	}
};

export const verifyRefreshToken = (token: string): JWTPayload | null => {
	try {
		const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
		if (
			typeof decoded === 'object' &&
			decoded &&
			'sub' in decoded &&
			'email' in decoded
		) {
			return {
				sub: (decoded as any).sub,
				email: (decoded as any).email,
			};
		}
		return null;
	} catch {
		return null;
	}
};

export const requireAuth = (
	req: Request,
	res: Response,
	next: NextFunction
) => {
	const h = req.headers.authorization;
	if (!h?.startsWith('Bearer '))
		return res.status(401).json({ error: 'Unauthorized' });
	const payload = verifyAccessToken(h.slice(7));

	if (!payload) {
		return res.status(401).json({ error: 'Invalid or expired token' });
	}

	(req as any).user = payload;
	next();
};

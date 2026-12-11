import jwt from 'jsonwebtoken';
import { HttpError } from './errorHandler.mjs';

export function issueToken(userId, jwtSecret) {
  return jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: String(userId), expiresIn: '7d' });
}

export function authenticate(db, jwtSecret) {
  const getUser = db.prepare('SELECT id, name, email, created_at AS createdAt FROM users WHERE id = ?');

  return (req, _res, next) => {
    const unauthorized = () => next(new HttpError(401, 'UNAUTHORIZED', 'A valid Bearer token is required.'));
    const match = /^Bearer +([^\s]+)$/i.exec(req.get('authorization') ?? '');
    if (!match) return unauthorized();

    let payload;
    try {
      payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) return unauthorized();
      return next(error);
    }

    const id = Number(payload?.sub);
    if (!Number.isSafeInteger(id) || id < 1) return unauthorized();

    const user = getUser.get(id);
    if (!user) return unauthorized();

    req.user = user;
    return next();
  };
}

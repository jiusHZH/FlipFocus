import jwt from 'jsonwebtoken';
import { HttpError } from './errorHandler.mjs';

export function issueToken(userId, jwtSecret) {
  return jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: String(userId), expiresIn: '7d' });
}

export function authenticate(db, jwtSecret) {
  const getUser = db.prepare('SELECT id, name, email, created_at AS createdAt FROM users WHERE id = ?');

  return (req, _res, next) => {
    const unauthorized = () => next(new HttpError(401, 'UNAUTHORIZED', 'A valid Bearer token is required.'));
    if (req.headersDistinct.authorization?.length !== 1) return unauthorized();
    const match = /^Bearer +([^\s]+)$/i.exec(req.get('authorization'));
    if (!match) return unauthorized();

    let payload;
    try {
      payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
    } catch {
      // Malformed JSON in a JWT can also raise a native parsing error.
      return unauthorized();
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)
      || !Number.isSafeInteger(payload.exp) || typeof payload.sub !== 'string'
      || !/^[1-9]\d*$/u.test(payload.sub)) return unauthorized();
    const id = Number(payload.sub);
    if (!Number.isSafeInteger(id)) return unauthorized();

    const user = getUser.get(id);
    if (!user) return unauthorized();

    req.user = user;
    return next();
  };
}

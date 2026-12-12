import { Router } from 'express';
import { transaction } from '../db.mjs';
import { issueToken } from '../middleware/auth.mjs';
import { HttpError } from '../middleware/errorHandler.mjs';
import { hashPassword, verifyPassword } from '../utils/password.mjs';
import { emailAddress, jsonObject, passwordText, trimmedText } from '../utils/validation.mjs';

const starterSubjects = [
  ['Algorithms', '#3B9C6F', 120, 'fern'],
  ['Mobile Dev', '#2F855A', 180, 'monstera'],
  ['English Reading', '#66A86E', 90, 'sprout'],
];

export function authRoutes({ db, jwtSecret, now, requireAuth }) {
  const routes = Router();
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, created_at)
    VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING
    RETURNING id, name, email, created_at AS createdAt
  `);
  const insertSubject = db.prepare(`
    INSERT INTO subjects (user_id, name, color, weekly_goal_minutes, plant_species, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const getLogin = db.prepare(`
    SELECT id, name, email, created_at AS createdAt, password_hash AS passwordHash
    FROM users WHERE email = ?
  `);

  routes.post('/register', async (req, res) => {
    const body = jsonObject(req.body);
    const name = trimmedText(body.name, 'name', 60);
    const email = emailAddress(body.email);
    const password = passwordText(body.password);
    const passwordHash = await hashPassword(password);
    const timestamp = now().toISOString();

    const user = transaction(db, () => {
      const created = insertUser.get(name, email, passwordHash, timestamp);
      if (!created) {
        throw new HttpError(409, 'EMAIL_ALREADY_EXISTS', 'An account already uses this email.', { field: 'email' });
      }
      for (const subject of starterSubjects) {
        insertSubject.run(created.id, ...subject, timestamp, timestamp);
      }
      return created;
    });

    res.status(201).json({ token: issueToken(user.id, jwtSecret), user });
  });

  routes.post('/login', async (req, res) => {
    const body = jsonObject(req.body);
    const email = emailAddress(body.email);
    const password = passwordText(body.password, 1);
    const account = getLogin.get(email);
    const matches = await verifyPassword(password, account?.passwordHash);
    if (!account || !matches) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    const { passwordHash, ...user } = account;
    res.json({ token: issueToken(user.id, jwtSecret), user });
  });

  routes.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  return routes;
}

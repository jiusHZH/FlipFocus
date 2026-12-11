import { Router } from 'express';
import { transaction } from '../db.mjs';
import { HttpError } from '../middleware/errorHandler.mjs';
import {
  enumValue, integer, invalid, isoTimestamp, jsonObject, noteText, queryInteger,
} from '../utils/validation.mjs';

const statuses = ['completed', 'interrupted'];

export function sessionRoutes({ db, now }) {
  const routes = Router();
  const selectSessions = `
    SELECT f.id, f.subject_id AS subjectId, s.name AS subjectName, s.color AS subjectColor,
      s.plant_species AS plantSpecies, f.planned_minutes AS plannedMinutes, f.actual_seconds AS actualSeconds,
      f.status, f.note, f.started_at AS startedAt, f.ended_at AS endedAt, f.created_at AS createdAt
    FROM sessions AS f
    JOIN subjects AS s ON s.id = f.subject_id AND s.user_id = f.user_id
    WHERE f.user_id = $userId
  `;
  const list = db.prepare(`
    ${selectSessions}
      AND ($subjectId IS NULL OR f.subject_id = $subjectId)
      AND ($status IS NULL OR f.status = $status)
    ORDER BY f.started_at DESC, f.id DESC
    LIMIT $limit
  `);
  const get = db.prepare(`${selectSessions} AND f.id = $id`);
  const getSubject = db.prepare('SELECT id FROM subjects WHERE id = ? AND user_id = ?');
  const insert = db.prepare(`
    INSERT INTO sessions (
      user_id, subject_id, planned_minutes, actual_seconds, status, note, started_at, ended_at, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const update = db.prepare('UPDATE sessions SET note = ? WHERE id = ? AND user_id = ?');
  const remove = db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?');

  routes.get('/', (req, res) => {
    const { subjectId, status, limit } = req.query;
    const sessions = list.all({
      userId: req.user.id,
      subjectId: subjectId === undefined ? null : queryInteger(subjectId, 'subjectId'),
      status: status === undefined ? null : enumValue(status, 'status', statuses),
      limit: limit === undefined ? 50 : queryInteger(limit, 'limit', 200),
    });
    res.json({ sessions });
  });

  routes.post('/', (req, res) => {
    const body = jsonObject(req.body);
    const subjectId = integer(body.subjectId, 'subjectId', 1, Number.MAX_SAFE_INTEGER);
    const plannedMinutes = integer(body.plannedMinutes, 'plannedMinutes', 1, 240);
    const actualSeconds = integer(body.actualSeconds, 'actualSeconds', 1, 86400);
    const status = enumValue(body.status, 'status', statuses);
    const note = body.note === undefined ? '' : noteText(body.note);
    const startedAt = isoTimestamp(body.startedAt, 'startedAt');
    const endedAt = isoTimestamp(body.endedAt, 'endedAt');
    if (endedAt < startedAt) invalid('endedAt', 'endedAt must be on or after startedAt.');

    const userId = req.user.id;
    const session = transaction(db, () => {
      if (!getSubject.get(subjectId, userId)) {
        throw new HttpError(404, 'NOT_FOUND', 'Subject not found.');
      }
      const { lastInsertRowid } = insert.run(
        userId, subjectId, plannedMinutes, actualSeconds, status, note, startedAt, endedAt, now().toISOString(),
      );
      return get.get({ userId, id: lastInsertRowid });
    });
    res.status(201).json({ session });
  });

  routes.patch('/:id', (req, res) => {
    const id = queryInteger(req.params.id, 'id');
    const note = noteText(jsonObject(req.body).note);
    const userId = req.user.id;
    const session = transaction(db, () => {
      if (!update.run(note, id, userId).changes) {
        throw new HttpError(404, 'NOT_FOUND', 'Session not found.');
      }
      return get.get({ userId, id });
    });
    res.json({ session });
  });

  routes.delete('/:id', (req, res) => {
    const id = queryInteger(req.params.id, 'id');
    if (!remove.run(id, req.user.id).changes) {
      throw new HttpError(404, 'NOT_FOUND', 'Session not found.');
    }
    res.json({ deleted: true, id });
  });

  return routes;
}

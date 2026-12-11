import { Router } from 'express';
import { transaction } from '../db.mjs';
import { HttpError } from '../middleware/errorHandler.mjs';
import { utcWeekBounds } from '../utils/dates.mjs';
import { enumValue, hexColor, integer, jsonObject, queryInteger, trimmedText } from '../utils/validation.mjs';

const plantSpecies = ['fern', 'monstera', 'sprout', 'cactus', 'bonsai', 'bamboo'];
const subjectFields = {
  name: value => trimmedText(value, 'name', 50),
  color: hexColor,
  weeklyGoalMinutes: value => integer(value, 'weeklyGoalMinutes', 10, 2400),
  plantSpecies: value => enumValue(value, 'plantSpecies', plantSpecies),
};

function subjectValues(body, partial = false) {
  const data = jsonObject(body);
  return Object.entries(subjectFields).map(([field, validate]) =>
    partial && !Object.hasOwn(data, field) ? null : validate(data[field]));
}

export function subjectRoutes({ db, now }) {
  const routes = Router();
  const selectSubjects = `
    SELECT s.id, s.name, s.color, s.weekly_goal_minutes AS weeklyGoalMinutes,
      s.plant_species AS plantSpecies, s.created_at AS createdAt, s.updated_at AS updatedAt,
      COUNT(f.id) AS totalSessions,
      SUM(CASE WHEN f.status = 'completed' AND f.started_at >= $weekStart AND f.started_at < $weekEnd
        THEN f.actual_seconds ELSE 0 END) / 60 AS weeklyCompletedMinutes
    FROM subjects AS s
    LEFT JOIN sessions AS f ON f.subject_id = s.id AND f.user_id = s.user_id
    WHERE s.user_id = $userId
  `;
  const list = db.prepare(`${selectSubjects} GROUP BY s.id ORDER BY s.id`);
  const get = db.prepare(`${selectSubjects} AND s.id = $id GROUP BY s.id`);
  const insert = db.prepare(`
    INSERT INTO subjects (user_id, name, color, weekly_goal_minutes, plant_species, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const update = db.prepare(`
    UPDATE subjects SET name = COALESCE(?, name), color = COALESCE(?, color),
      weekly_goal_minutes = COALESCE(?, weekly_goal_minutes), plant_species = COALESCE(?, plant_species),
      updated_at = ?
    WHERE id = ? AND user_id = ?
  `);
  const remove = db.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?');

  function weekParams(userId, date) {
    const [weekStart, weekEnd] = utcWeekBounds(date);
    return { userId, weekStart, weekEnd };
  }

  routes.get('/', (req, res) => {
    res.json({ subjects: list.all(weekParams(req.user.id, now())) });
  });

  routes.post('/', (req, res) => {
    const fields = subjectValues(req.body);
    const date = now();
    const timestamp = date.toISOString();
    const subject = transaction(db, () => {
      const { lastInsertRowid } = insert.run(req.user.id, ...fields, timestamp, timestamp);
      return get.get({ ...weekParams(req.user.id, date), id: lastInsertRowid });
    });
    res.status(201).json({ subject });
  });

  routes.put('/:id', (req, res) => {
    const id = queryInteger(req.params.id, 'id');
    const fields = subjectValues(req.body, true);
    const date = now();
    const subject = transaction(db, () => {
      if (fields.some(field => field !== null)) {
        update.run(...fields, date.toISOString(), id, req.user.id);
      }
      return get.get({ ...weekParams(req.user.id, date), id });
    });
    if (!subject) throw new HttpError(404, 'NOT_FOUND', 'Subject not found.');
    res.json({ subject });
  });

  routes.delete('/:id', (req, res) => {
    const id = queryInteger(req.params.id, 'id');
    if (!remove.run(id, req.user.id).changes) {
      throw new HttpError(404, 'NOT_FOUND', 'Subject not found.');
    }
    res.json({ deleted: true, id });
  });

  return routes;
}

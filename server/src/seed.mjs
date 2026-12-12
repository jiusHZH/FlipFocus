import { openDatabase, transaction } from './db.mjs';
import { addUtcDays, utcDayStart } from './utils/dates.mjs';
import { hashSeedPassword } from './utils/password.mjs';

const email = 'demo@flipfocus.app';
const subjects = [
  ['Algorithms', '#3B9C6F', 120, 'fern'],
  ['Mobile Dev', '#2F855A', 180, 'monstera'],
  ['English Reading', '#66A86E', 90, 'sprout'],
  ['Visual Design', '#558A65', 100, 'bonsai'],
];

const sessions = [
  [4, 0, 40, 40, 'completed', 'Practiced graph traversal problems.'],
  [3, 1, 35, 35, 'completed', 'Connected the focus timer to the API.'],
  [2, 2, 20, 20, 'completed', 'Read and annotated a chapter.'],
  [2, 3, 25, 8, 'interrupted', 'Sketched the first layout before class.'],
  [1, 3, 45, 45, 'completed', 'Refined the planet and plant illustrations.'],
  [0, 1, 30, 30, 'completed', 'Tested the focus flow on a phone.'],
];

export function seedDemo(db, now = new Date()) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?');
  if (existing.get(email)) return false;
  // Derive the password outside the write lock and recheck after concurrent starts.
  const passwordHash = hashSeedPassword('FlipFocus123!');
  return transaction(db, () => {
    if (existing.get(email)) return false;

    const today = utcDayStart(now);
    const createdAt = addUtcDays(today, -4).toISOString();
    const { lastInsertRowid: userId } = db.prepare(`
      INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)
    `).run('FlipFocus Demo', email, passwordHash, createdAt);

    const insertSubject = db.prepare(`
      INSERT INTO subjects (user_id, name, color, weekly_goal_minutes, plant_species, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const subjectIds = subjects.map(subject => insertSubject.run(
      userId, ...subject, createdAt, createdAt,
    ).lastInsertRowid);

    const insertSession = db.prepare(`
      INSERT INTO sessions (user_id, subject_id, planned_minutes, actual_seconds, status, note, started_at,
        ended_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const [daysAgo, subject, planned, duration, status, note] of sessions) {
      const startOfDay = addUtcDays(today, -daysAgo);
      const intendedEnd = new Date(startOfDay);
      intendedEnd.setUTCHours(status === 'interrupted' ? 15 : 10);
      const end = Math.min(intendedEnd.getTime(), now.getTime());
      const start = Math.max(startOfDay.getTime(), end - duration * 60_000);
      const actualSeconds = Math.max(1, Math.floor((end - start) / 1000));
      const endedAt = new Date(end).toISOString();
      insertSession.run(
        userId, subjectIds[subject], planned, actualSeconds, status, note,
        new Date(start).toISOString(), endedAt, endedAt,
      );
    }
    return true;
  });
}

if (import.meta.main) {
  const db = openDatabase();
  try {
    console.log(seedDemo(db) ? 'Demo account seeded.' : 'Demo account already exists.');
  } finally {
    db.close();
  }
}

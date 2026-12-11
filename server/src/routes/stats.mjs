import { Router } from 'express';
import { addUtcDays, dayMilliseconds, utcDayStart } from '../utils/dates.mjs';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const planetStages = [
  { minutes: 0, name: 'Seedling' },
  { minutes: 120, name: 'Sprouting Meadow' },
  { minutes: 300, name: 'Growing Grove' },
  { minutes: 600, name: 'Flourishing Forest' },
  { minutes: 1200, name: 'Living Planet' },
];

function getPlanetStage(minutes) {
  const index = planetStages.findLastIndex(stage => minutes >= stage.minutes);
  return {
    level: index + 1,
    name: planetStages[index].name,
    nextLevelMinutes: planetStages[index + 1]?.minutes ?? planetStages[index].minutes,
  };
}

function getStreaks(days, today) {
  let longestStreakDays = 0;
  let run = 0;
  let previous = -Infinity;
  for (const [date, { completed }] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    const day = Date.parse(date);
    if (!completed || day > today.getTime()) continue;
    run = day - previous === dayMilliseconds ? run + 1 : 1;
    longestStreakDays = Math.max(longestStreakDays, run);
    previous = day;
  }
  const currentStreakDays = today.getTime() - previous <= dayMilliseconds ? run : 0;
  return { longestStreakDays, currentStreakDays };
}

export function statsRoutes({ db, now }) {
  const routes = Router();
  const statsBySubjectAndDay = db.prepare(`
    SELECT s.id AS subjectId, s.name, s.color, s.plant_species AS plantSpecies,
      SUBSTR(f.started_at, 1, 10) AS date, COUNT(f.id) AS sessions,
      SUM(CASE WHEN f.status = 'completed' THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN f.status = 'completed' THEN f.actual_seconds ELSE 0 END) AS seconds
    FROM subjects AS s
    LEFT JOIN sessions AS f ON f.subject_id = s.id AND f.user_id = s.user_id
    WHERE s.user_id = ?
    GROUP BY s.id, date
    ORDER BY s.id
  `);

  routes.get('/summary', (req, res) => {
    const subjects = new Map();
    const days = new Map();
    let totalSessions = 0;
    let completedSessions = 0;
    let totalSeconds = 0;

    for (const row of statsBySubjectAndDay.iterate(req.user.id)) {
      const { subjectId, name, color, plantSpecies, date, sessions, completed, seconds } = row;
      const subject = subjects.get(subjectId) ?? { subjectId, name, color, plantSpecies, seconds: 0, sessions: 0 };
      subject.seconds += seconds;
      subject.sessions += sessions;
      subjects.set(subjectId, subject);
      totalSessions += sessions;
      completedSessions += completed;
      totalSeconds += seconds;

      if (date) {
        const day = days.get(date) ?? { seconds: 0, completed: 0 };
        day.seconds += seconds;
        day.completed += completed;
        days.set(date, day);
      }
    }

    const today = utcDayStart(now());
    const totalFocusedMinutes = Math.floor(totalSeconds / 60);
    const dailyMinutes = Array.from({ length: 7 }, (_, index) => {
      const day = addUtcDays(today, index - 6);
      const date = day.toISOString().slice(0, 10);
      return { date, label: weekday.format(day), minutes: Math.floor((days.get(date)?.seconds ?? 0) / 60) };
    });
    const subjectBreakdown = Array.from(subjects.values(), ({ seconds, ...subject }) => ({
      ...subject, minutes: Math.floor(seconds / 60),
    }));

    res.json({
      summary: {
        totalSessions,
        completedSessions,
        interruptedSessions: totalSessions - completedSessions,
        completionRate: totalSessions ? Math.round(completedSessions * 100 / totalSessions) : 0,
        totalFocusedMinutes,
        ...getStreaks(days, today),
        plantsGrown: completedSessions,
        planetStage: getPlanetStage(totalFocusedMinutes),
        dailyMinutes,
        subjectBreakdown,
      },
    });
  });

  return routes;
}

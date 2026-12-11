import cors from 'cors';
import express from 'express';
import { authenticate } from './middleware/auth.mjs';
import { errorHandler, notFound } from './middleware/errorHandler.mjs';
import { authRoutes } from './routes/auth.mjs';
import { sessionRoutes } from './routes/sessions.mjs';
import { statsRoutes } from './routes/stats.mjs';
import { subjectRoutes } from './routes/subjects.mjs';

export function createApp({
  db,
  jwtSecret = process.env.JWT_SECRET || 'flipfocus-local-development-secret',
  now = () => new Date(),
}) {
  const app = express();
  const requireAuth = authenticate(db, jwtSecret);
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ strict: false }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'flipfocus-api', timestamp: now().toISOString() });
  });
  app.use('/api/auth', authRoutes({ db, jwtSecret, now, requireAuth }));
  app.use('/api/subjects', requireAuth, subjectRoutes({ db, now }));
  app.use('/api/sessions', requireAuth, sessionRoutes({ db, now }));
  app.use('/api/stats', requireAuth, statsRoutes({ db, now }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

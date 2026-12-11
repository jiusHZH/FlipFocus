import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../src/app.mjs';
import { openDatabase } from '../src/db.mjs';

const account = { name: 'Alex Chen', email: 'alex@example.test', password: 'Password123' };
const fixedDate = '2026-12-11T12:00:00.000Z';

async function startApi(t, options = {}) {
  const db = options.db ?? openDatabase(':memory:');
  const app = createApp({ db, jwtSecret: 'integration-test', now: () => new Date(fixedDate) });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    try {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    } finally {
      if (!options.db) db.close();
    }
  });
  await once(server, 'listening');

  return async (method, path, { token, data, raw } = {}) => {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (data !== undefined || raw !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers,
      body: raw ?? JSON.stringify(data),
    });
    assert.match(response.headers.get('content-type'), /^application\/json\b/);
    return { status: response.status, body: await response.json() };
  };
}

function expectError(result, status, code) {
  assert.equal(result.status, status, JSON.stringify(result.body.error));
  assert.deepEqual(Object.keys(result.body), ['error']);
  assert.deepEqual(Object.keys(result.body.error).sort(), ['code', 'details', 'message']);
  assert.equal(result.body.error.code, code);
  assert.equal(typeof result.body.error.message, 'string');
}

async function register(api, data = account) {
  const result = await api('POST', '/auth/register', { data });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(typeof result.body.token, 'string');
  return result.body;
}

test('health returns service name and ISO timestamp without authentication', async t => {
  const api = await startApi(t);
  assert.deepEqual(await api('GET', '/health'), {
    status: 200,
    body: { status: 'ok', service: 'flipfocus-api', timestamp: fixedDate },
  });
});

test('register, login and me expose the public user fields', async t => {
  const api = await startApi(t);
  const { token, user } = await register(api, { ...account, email: ' Alex@Example.TEST ' });
  assert.deepEqual(user, { id: 1, name: account.name, email: account.email, createdAt: fixedDate });
  assert.deepEqual(await api('GET', '/auth/me', { token }), { status: 200, body: { user } });

  const login = await api('POST', '/auth/login', { data: account });
  assert.equal(login.status, 200);
  assert.deepEqual(login.body.user, user);
  assert.equal((await api('GET', '/auth/me', { token: login.body.token })).status, 200);
  expectError(await api('POST', '/auth/register', { data: account }), 409, 'EMAIL_ALREADY_EXISTS');
});

test('auth rejects absent or invalid credentials', async t => {
  const api = await startApi(t);
  await register(api);
  expectError(await api('GET', '/auth/me'), 401, 'UNAUTHORIZED');
  expectError(await api('GET', '/auth/me', { token: 'invalid' }), 401, 'UNAUTHORIZED');
  expectError(await api('POST', '/auth/login', {
    data: { ...account, password: 'wrong-password' },
  }), 401, 'INVALID_CREDENTIALS');
  expectError(await api('POST', '/auth/login', {
    data: { ...account, password: 'wrong' },
  }), 401, 'INVALID_CREDENTIALS');
  expectError(await api('POST', '/auth/login', {
    data: { ...account, email: 'unknown@example.test' },
  }), 401, 'INVALID_CREDENTIALS');
});

test('auth validates input and returns the JSON error envelope on malformed requests', async t => {
  const api = await startApi(t);
  for (const data of [
    { ...account, name: ' ' },
    { ...account, email: 'bad-address' },
    { ...account, email: 'alex..chen@example.test' },
    { ...account, email: 'alex@-example.test' },
    { ...account, password: '12345' },
    [],
  ]) {
    expectError(await api('POST', '/auth/register', { data }), 400, 'VALIDATION_ERROR');
  }
  expectError(await api('POST', '/auth/register', { raw: '{"name":' }), 400, 'INVALID_JSON');
  expectError(await api('GET', '/missing'), 404, 'NOT_FOUND');
});

const subjectDraft = { name: 'Databases', color: '#3B9C6F', weeklyGoalMinutes: 120, plantSpecies: 'fern' };
const sessionDraft = {
  plannedMinutes: 25,
  actualSeconds: 1500,
  status: 'completed',
  startedAt: '2026-12-11T08:00:00.000Z',
  endedAt: '2026-12-11T08:25:00.000Z',
};

async function createSubject(api, token, data = subjectDraft) {
  const result = await api('POST', '/subjects', { token, data });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.subject;
}

async function createSession(api, token, subjectId, overrides = {}) {
  const result = await api('POST', '/sessions', {
    token,
    data: { ...sessionDraft, subjectId, ...overrides },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.session;
}

test('registration creates three starter subjects and subject CRUD stays scoped to the owner', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { token: outsider } = await register(api, { ...account, email: 'other@example.test' });
  const starters = await api('GET', '/subjects', { token });
  assert.equal(starters.status, 200);
  assert.deepEqual(starters.body.subjects.map(subject => subject.name), [
    'Algorithms', 'Mobile Dev', 'English Reading',
  ]);

  const subject = await createSubject(api, token);
  assert.deepEqual(subject, {
    id: subject.id,
    ...subjectDraft,
    weeklyCompletedMinutes: 0,
    totalSessions: 0,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  });

  const path = `/subjects/${subject.id}`;
  expectError(await api('PUT', path, { token: outsider, data: { name: 'Stolen' } }), 404, 'NOT_FOUND');
  expectError(await api('DELETE', path, { token: outsider }), 404, 'NOT_FOUND');
  assert.equal((await api('GET', '/subjects', { token: outsider })).body.subjects.length, 3);

  const update = await api('PUT', path, { token, data: { weeklyGoalMinutes: 200, plantSpecies: 'bonsai' } });
  assert.deepEqual(update, {
    status: 200,
    body: { subject: { ...subject, weeklyGoalMinutes: 200, plantSpecies: 'bonsai' } },
  });
  assert.deepEqual(await api('PUT', path, { token, data: {} }), update);
  await createSession(api, token, subject.id);
  assert.deepEqual(await api('DELETE', path, { token }), {
    status: 200,
    body: { deleted: true, id: subject.id },
  });
  assert.deepEqual(await api('GET', '/sessions', { token }), { status: 200, body: { sessions: [] } });
});

test('sessions support joined fields, filters, note edits and scoped deletion', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { token: outsider } = await register(api, { ...account, email: 'other@example.test' });
  const subject = await createSubject(api, token);
  const another = await createSubject(api, token, { ...subjectDraft, name: 'Compilers' });

  const completed = await createSession(api, token, subject.id, {
    startedAt: '2026-12-11T16:00:00+08:00',
  });
  assert.deepEqual(completed, {
    id: completed.id,
    subjectId: subject.id,
    subjectName: subject.name,
    subjectColor: subject.color,
    plantSpecies: subject.plantSpecies,
    ...sessionDraft,
    note: '',
    createdAt: fixedDate,
  });
  const interrupted = await createSession(api, token, subject.id, { status: 'interrupted' });
  await createSession(api, token, another.id);

  assert.deepEqual(await api('GET', `/sessions?subjectId=${subject.id}&status=completed&limit=1`, {
    token,
  }), { status: 200, body: { sessions: [completed] } });
  assert.deepEqual((await api('GET', `/sessions?subjectId=${subject.id}&limit=1`, {
    token,
  })).body.sessions, [interrupted]);
  assert.deepEqual((await api('GET', `/sessions?subjectId=${subject.id}`, {
    token: outsider,
  })).body.sessions, []);
  expectError(await api('POST', '/sessions', {
    token: outsider,
    data: { ...sessionDraft, subjectId: subject.id },
  }), 404, 'NOT_FOUND');

  const path = `/sessions/${completed.id}`;
  expectError(await api('PATCH', path, { token: outsider, data: { note: 'Stolen' } }), 404, 'NOT_FOUND');
  expectError(await api('DELETE', path, { token: outsider }), 404, 'NOT_FOUND');
  assert.deepEqual(await api('PATCH', path, { token, data: { note: 'Read chapter 4' } }), {
    status: 200,
    body: { session: { ...completed, note: 'Read chapter 4' } },
  });
  assert.deepEqual(await api('DELETE', path, { token }), {
    status: 200,
    body: { deleted: true, id: completed.id },
  });
  expectError(await api('DELETE', path, { token }), 404, 'NOT_FOUND');
});

test('subject and session endpoints validate fields, ids and filters', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const subject = await createSubject(api, token);
  const session = await createSession(api, token, subject.id);
  for (const [field, value] of Object.entries({
    name: 'x'.repeat(51),
    color: '#fff',
    weeklyGoalMinutes: 9,
    plantSpecies: 'rose',
  })) {
    const error = await api('PUT', `/subjects/${subject.id}`, { token, data: { [field]: value } });
    expectError(error, 400, 'VALIDATION_ERROR');
    assert.equal(error.body.error.details.field, field);
  }
  expectError(await api('POST', '/subjects', { token, data: { name: 'Incomplete' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('DELETE', '/subjects/abc', { token }), 400, 'VALIDATION_ERROR');

  for (const [field, value] of Object.entries({
    subjectId: '1',
    plannedMinutes: 241,
    actualSeconds: 0,
    status: 'idle',
    note: 'x'.repeat(501),
    startedAt: '2026-02-30T10:00:00Z',
    endedAt: '2026-12-11T07:59:00Z',
  })) {
    const error = await api('POST', '/sessions', {
      token,
      data: { ...sessionDraft, subjectId: subject.id, [field]: value },
    });
    expectError(error, 400, 'VALIDATION_ERROR');
    assert.equal(error.body.error.details.field, field);
  }
  for (const query of ['limit=0', 'limit=201', 'limit=2.5', 'status=idle', 'subjectId=0', 'limit=1&limit=2']) {
    expectError(await api('GET', `/sessions?${query}`, { token }), 400, 'VALIDATION_ERROR');
  }
  for (const data of [{}, { note: null }]) {
    expectError(await api('PATCH', `/sessions/${session.id}`, { token, data }), 400, 'VALIDATION_ERROR');
  }
  for (const path of ['/subjects', '/sessions', '/stats/summary']) {
    expectError(await api('GET', path), 401, 'UNAUTHORIZED');
  }
});

test('summary aggregates completed minutes, attendance, streaks and planet progression', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { token: outsider } = await register(api, { ...account, email: 'other@example.test' });
  const subject = await createSubject(api, token);
  const outsiderSubject = await createSubject(api, outsider);
  await createSession(api, outsider, outsiderSubject.id);
  const entries = [
    ['06', 10, 'completed'],
    ['07', 25, 'completed'],
    ['08', 35, 'completed'],
    ['09', 15, 'interrupted'],
    ['10', 45, 'completed'],
    ['11', 30, 'completed'],
  ];
  for (const [day, minutes, status] of entries) {
    await createSession(api, token, subject.id, {
      startedAt: `2026-12-${day}T08:00:00.000Z`,
      endedAt: `2026-12-${day}T09:00:00.000Z`,
      actualSeconds: minutes * 60,
      status,
    });
  }

  const { body: { subjects } } = await api('GET', '/subjects', { token });
  assert.deepEqual(subjects.find(row => row.id === subject.id), {
    ...subject, weeklyCompletedMinutes: 135, totalSessions: 6,
  });

  const { status, body: { summary } } = await api('GET', '/stats/summary', { token });
  assert.equal(status, 200);
  const { dailyMinutes, subjectBreakdown, ...totals } = summary;
  assert.deepEqual(totals, {
    totalSessions: 6,
    completedSessions: 5,
    interruptedSessions: 1,
    completionRate: 83,
    totalFocusedMinutes: 145,
    longestStreakDays: 3,
    currentStreakDays: 2,
    plantsGrown: 5,
    planetStage: { level: 2, name: 'Sprouting Meadow', nextLevelMinutes: 300 },
  });
  assert.deepEqual(dailyMinutes, [
    { date: '2026-12-05', label: 'Sat', minutes: 0 },
    { date: '2026-12-06', label: 'Sun', minutes: 10 },
    { date: '2026-12-07', label: 'Mon', minutes: 25 },
    { date: '2026-12-08', label: 'Tue', minutes: 35 },
    { date: '2026-12-09', label: 'Wed', minutes: 0 },
    { date: '2026-12-10', label: 'Thu', minutes: 45 },
    { date: '2026-12-11', label: 'Fri', minutes: 30 },
  ]);
  assert.deepEqual(subjectBreakdown.find(row => row.subjectId === subject.id), {
    subjectId: subject.id, name: subject.name, color: subject.color, plantSpecies: subject.plantSpecies,
    minutes: 145, sessions: 6,
  });
});

test('empty statistics supply seven zero-filled days and baseline totals', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { status, body: { summary } } = await api('GET', '/stats/summary', { token });
  assert.equal(status, 200);
  assert.equal(summary.completionRate, 0);
  assert.equal(summary.totalFocusedMinutes, 0);
  assert.equal(summary.currentStreakDays, 0);
  assert.equal(summary.longestStreakDays, 0);
  assert.equal(summary.plantsGrown, 0);
  assert.equal(summary.planetStage.level, 1);
  assert.equal(summary.dailyMinutes.length, 7);
  assert.ok(summary.dailyMinutes.every(day => day.minutes === 0));
});

test('the final planet stage keeps a numeric progress target', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const subject = await createSubject(api, token);
  for (const day of ['07', '08', '09', '10', '11']) {
    await createSession(api, token, subject.id, {
      plannedMinutes: 240,
      actualSeconds: 14_400,
      startedAt: `2026-12-${day}T08:00:00.000Z`,
      endedAt: `2026-12-${day}T12:00:00.000Z`,
    });
  }
  const { body: { summary } } = await api('GET', '/stats/summary', { token });
  assert.deepEqual(summary.planetStage, { level: 5, name: 'Living Planet', nextLevelMinutes: 1200 });
});

test('demo seed is idempotent and exposes the five-day fixture through the API', async t => {
  const { seedDemo } = await import('../src/seed.mjs');
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  seedDemo(db, new Date(fixedDate));
  seedDemo(db, new Date(fixedDate));
  const api = await startApi(t, { db });

  const login = await api('POST', '/auth/login', {
    data: { email: 'demo@flipfocus.app', password: 'FlipFocus123!' },
  });
  assert.equal(login.status, 200);
  const { token } = login.body;
  const { body: { sessions } } = await api('GET', '/sessions', { token });
  const { body: { subjects } } = await api('GET', '/subjects', { token });
  assert.equal(subjects.length, 4);
  assert.equal(sessions.length, 6);
  assert.equal(sessions.filter(session => session.status === 'completed').length, 5);
  assert.deepEqual([...new Set(sessions.map(session => session.startedAt.slice(0, 10)))].sort(), [
    '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
  ]);
});

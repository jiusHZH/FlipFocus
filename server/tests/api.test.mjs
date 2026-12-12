import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.mjs';
import { openDatabase } from '../src/db.mjs';

const account = { name: 'Alex Chen', email: 'alex@example.test', password: 'Password123' };
const fixedDate = '2026-12-11T12:00:00.000Z';

async function startApi(t, options = {}) {
  const db = options.db ?? openDatabase(':memory:');
  const app = createApp({ db, jwtSecret: 'integration-test', now: options.now ?? (() => new Date(fixedDate)) });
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

  return async (method, path, { token, data, raw, authorization } = {}) => {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (authorization) headers.authorization = authorization;
    if (data !== undefined || raw !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers,
      body: raw ?? JSON.stringify(data),
    });
    assert.match(response.headers.get('content-type'), /^application\/json\b/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.has('x-powered-by'), false);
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

test('JWT verification rejects malformed headers, invalid payloads and stale users', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const api = await startApi(t, { db });
  const { token, user } = await register(api);
  const secret = 'integration-test';
  const issued = jwt.verify(token, secret, { algorithms: ['HS256'] });
  assert.equal(issued.sub, String(user.id));
  assert.equal(issued.exp - issued.iat, 7 * 86400);

  for (const authorization of ['Basic ' + token, 'Bearer', 'Bearer ' + token + ' extra', token]) {
    expectError(await api('GET', '/auth/me', { authorization }), 401, 'UNAUTHORIZED');
  }
  const malformed = [token.split('.')[0], Buffer.from('{').toString('base64url'), 'invalid'].join('.');
  for (const bad of [
    malformed,
    jwt.sign(issued, secret, { algorithm: 'HS384' }),
    jwt.sign(issued, 'another-secret'),
    jwt.sign({ ...issued, exp: 1 }, secret),
    jwt.sign({ sub: issued.sub }, secret),
    jwt.sign('text', secret),
    ...[1, true, ['1'], {}, null, '01', ' 1', '1e0', '1.0', '0', '-1', '9007199254740992']
      .map(sub => jwt.sign({ ...issued, sub }, secret)),
  ]) {
    expectError(await api('GET', '/auth/me', { token: bad }), 401, 'UNAUTHORIZED');
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  expectError(await api('GET', '/subjects', { token }), 401, 'UNAUTHORIZED');
});

test('authentication bounds passwords, salts hashes and normalizes login email', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const api = await startApi(t, { db });
  const password = '🌱'.repeat(1024);
  for (const path of ['/auth/register', '/auth/login']) {
    for (const invalid of [password + 'x', 'x'.repeat(90000), [], null]) {
      const result = await api('POST', path, { data: { ...account, password: invalid } });
      expectError(result, 400, 'VALIDATION_ERROR');
      assert.equal(result.body.error.details.field, 'password');
    }
  }
  const { user } = await register(api, { ...account, password });
  await register(api, { ...account, password, email: 'second@example.test' });
  const hashes = db.prepare('SELECT password_hash FROM users').all().map(row => row.password_hash);
  assert.notEqual(hashes[0], hashes[1]);
  assert.match(hashes[0], /^[a-f0-9]{32}:[a-f0-9]{128}$/);
  const data = { email: '  ALEX@EXAMPLE.TEST ', password };
  assert.deepEqual((await api('POST', '/auth/login', { data })).body.user, user);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run('broken', user.id);
  expectError(await api('POST', '/auth/login', { data }), 401, 'INVALID_CREDENTIALS');
});

test('oversized bodies and production errors have safe JSON responses', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  });
  assert.throws(() => createApp({ db, jwtSecret: ' ' }), /JWT_SECRET/);
  const api = await startApi(t, { db });
  expectError(await api('POST', '/auth/register', {
    data: { ...account, name: 'x'.repeat(102400) },
  }), 413, 'PAYLOAD_TOO_LARGE');
  const log = t.mock.method(console, 'error', () => {});
  db.exec(`CREATE TRIGGER fail_insert BEFORE INSERT ON subjects
    BEGIN SELECT RAISE(ABORT, 'private SQLite detail'); END`);
  const failed = await api('POST', '/auth/register', { data: account });
  expectError(failed, 500, 'INTERNAL_ERROR');
  assert.deepEqual(failed.body.error.details, {});
  assert.doesNotMatch(JSON.stringify(failed.body), /sqlite|stack|private/i);
  assert.doesNotMatch(log.mock.calls.flatMap(call => call.arguments).join(' '), /sqlite|stack|private/i);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
  db.exec('DROP TRIGGER fail_insert');
  await register(api);
});

test('competing registrations and session writes preserve owner isolation and atomicity', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const api = await startApi(t, { db });
  const results = await Promise.all([account.email, ' ALEX@example.test ', 'alex@EXAMPLE.TEST'].map(
    email => api('POST', '/auth/register', { data: { ...account, email } }),
  ));
  assert.deepEqual(results.map(row => row.status).sort(), [201, 409, 409]);
  const { token, user } = results.find(row => row.status === 201).body;
  const { subjects } = (await api('GET', '/subjects', { token })).body;
  assert.equal(subjects.length, 3);
  const subjectId = subjects[0].id;
  const outsider = await register(api, { ...account, email: 'other@example.test' });
  const sessions = await Promise.all(Array.from({ length: 12 }, () => createSession(api, token, subjectId)));
  assert.equal(new Set(sessions.map(row => row.id)).size, sessions.length);
  assert.deepEqual((await api('GET', '/sessions', { token: outsider.token })).body.sessions, []);
  assert.equal((await api('GET', '/stats/summary', { token: outsider.token })).body.summary.totalSessions, 0);
  expectError(await api('POST', '/sessions', {
    token: outsider.token, data: { ...sessionDraft, subjectId, userId: user.id },
  }), 404, 'NOT_FOUND');
  assert.throws(() => db.prepare('UPDATE sessions SET user_id = ?').run(outsider.user.id), /FOREIGN KEY/);
  const deletes = await Promise.all([1, 2].map(() => api('DELETE', '/subjects/' + subjectId, { token })));
  assert.deepEqual(deletes.map(row => row.status).sort(), [200, 404]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0);
});

test('integer bounds, ISO calendar dates, offsets and fractional time ordering', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { id: subjectId } = await createSubject(api, token, { ...subjectDraft, weeklyGoalMinutes: 10 });
  const path = '/subjects/' + subjectId;
  for (const weeklyGoalMinutes of [2401, 10.5, null, '10', false]) {
    expectError(await api('PUT', path, { token, data: { weeklyGoalMinutes } }), 400, 'VALIDATION_ERROR');
  }
  assert.equal((await api('PUT', path, { token, data: { weeklyGoalMinutes: 2400 } })).status, 200);
  for (const fields of [
    { subjectId: 0 }, { subjectId: Number.MAX_SAFE_INTEGER + 1 }, { subjectId: 1.5 },
    { plannedMinutes: 0 }, { plannedMinutes: 1.1 }, { actualSeconds: 86401 },
    { actualSeconds: 2.5 }, { actualSeconds: 'NaN' }, { actualSeconds: true },
    { startedAt: '2026-02-29T12:00:00Z' }, { startedAt: '2026-04-31T12:00:00Z' },
    { startedAt: '2026-12-11T08:00:00' }, { startedAt: '2026-12-10T24:00:00Z' },
    { endedAt: '2026-12-11T08:30:00+24:00' }, { endedAt: '2026-12-11T08:30:00+01:00' },
    { endedAt: '2026-13-01T12:00:00Z' }, { endedAt: null },
    { startedAt: '2026-12-11T08:00:00.00011Z', endedAt: '2026-12-11T08:00:00.0001Z' },
  ]) {
    expectError(await api('POST', '/sessions', {
      token, data: { ...sessionDraft, subjectId, ...fields },
    }), 400, 'VALIDATION_ERROR');
  }
  const raw = JSON.stringify({ ...sessionDraft, subjectId });
  expectError(await api('POST', '/sessions', { token, raw: raw.replace('1500', '1e999') }), 400, 'VALIDATION_ERROR');
  expectError(await api('POST', '/sessions', { token, raw: raw.replace('1500', 'NaN') }), 400, 'INVALID_JSON');
  const leap = await createSession(api, token, subjectId, {
    startedAt: '2024-02-29T23:59:59.1234Z', endedAt: '2024-03-01T07:59:59.123400+08:00',
    actualSeconds: 1, plannedMinutes: 1,
  });
  assert.equal(leap.startedAt, leap.endedAt);
  assert.equal(leap.startedAt, '2024-02-29T23:59:59.123Z');
  await createSession(api, token, subjectId, { plannedMinutes: 240, actualSeconds: 86400, note: '🌱'.repeat(500) });
});

test('session filters validate all supplied values and respect default and maximum page sizes', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const api = await startApi(t, { db });
  const { token, user } = await register(api);
  const { id } = await createSubject(api, token);
  db.prepare(`
    WITH RECURSIVE ids(i) AS (VALUES(1) UNION ALL SELECT i + 1 FROM ids WHERE i < 201)
    INSERT INTO sessions (user_id, subject_id, planned_minutes, actual_seconds, status, started_at, ended_at, created_at)
    SELECT ?, ?, 1, 60, 'completed', ?, ?, ? FROM ids
  `).run(user.id, id, sessionDraft.startedAt, sessionDraft.endedAt, fixedDate);
  for (const query of [
    'limit=', 'limit=-1', 'limit=1e2', 'limit=Infinity', 'limit=NaN', 'limit=+1', 'limit=0x10',
    'subjectId=', 'subjectId=1.5', 'subjectId=-2', 'subjectId=9007199254740992', 'subjectId=1&subjectId=1',
    'status=', 'status=Completed', 'status=completed&status=interrupted',
  ]) {
    expectError(await api('GET', '/sessions?' + query, { token }), 400, 'VALIDATION_ERROR');
  }
  const list = async query => (await api('GET', '/sessions' + query, { token })).body.sessions;
  assert.equal((await list('')).length, 50);
  const page = await list('?limit=200&status=completed&subjectId=' + id);
  assert.equal(page.length, 200);
  assert.deepEqual(page.map(row => row.id), Array.from({ length: 200 }, (_, i) => 201 - i));
  assert.deepEqual(await list('?status=interrupted'), []);
});

test('UTC week, streak and daily buckets handle offsets, duplicate days and the new year', async t => {
  let date = '2027-01-01T00:00:01Z';
  const api = await startApi(t, { now: () => new Date(date) });
  const { token } = await register(api);
  const { subjects } = (await api('GET', '/subjects', { token })).body;
  const [first, second] = subjects;
  const add = (subject, at, actualSeconds, status = 'completed') => createSession(api, token, subject.id, {
    startedAt: at, endedAt: at, actualSeconds, status,
  });
  await add(first, '2026-12-28T07:59:59+08:00', 120);
  await add(first, '2026-12-28T08:00:00+08:00', 31);
  await add(first, '2026-12-28T00:00:01Z', 29);
  await add(first, '2026-12-29T00:00:00Z', 60);
  await add(first, '2026-12-30T00:00:00Z', 60);
  await add(second, '2027-01-01T07:59:59+08:00', 60);
  await add(first, '2027-01-01T00:00:00Z', 600, 'interrupted');
  const summary = async () => (await api('GET', '/stats/summary', { token })).body.summary;
  const yesterday = await summary();
  assert.equal(yesterday.currentStreakDays, 5);
  assert.equal(yesterday.longestStreakDays, 5);
  assert.equal(yesterday.completionRate, 86);
  assert.equal(yesterday.totalFocusedMinutes, 6);
  assert.deepEqual(yesterday.dailyMinutes.map(day => day.minutes), [0, 2, 1, 1, 1, 1, 0]);
  assert.deepEqual(yesterday.dailyMinutes.at(-1), { date: '2027-01-01', label: 'Fri', minutes: 0 });
  assert.deepEqual(yesterday.subjectBreakdown.map(row => [row.subjectId, row.minutes, row.sessions]), [
    [first.id, 5, 6], [second.id, 1, 1], [subjects[2].id, 0, 0],
  ]);
  await add(second, date, 60);
  assert.equal((await summary()).currentStreakDays, 6);
  await add(first, '2027-01-04T00:00:00Z', 600);
  const weekly = (await api('GET', '/subjects', { token })).body.subjects;
  assert.deepEqual(weekly.map(row => row.weeklyCompletedMinutes), [3, 2, 0]);
  date = '2027-01-03T23:59:59Z';
  assert.equal((await summary()).currentStreakDays, 0);
  assert.equal((await summary()).longestStreakDays, 6);
  date = '2027-01-04T00:00:00Z';
  assert.equal((await summary()).currentStreakDays, 1);
  assert.equal((await api('GET', '/subjects', { token })).body.subjects[0].weeklyCompletedMinutes, 10);
});

test('planet levels unlock exactly at each completed-minute threshold', async t => {
  const api = await startApi(t);
  const { token } = await register(api);
  const { id } = await createSubject(api, token);
  let previous = 0;
  for (const [minutes, level, target] of [
    [119, 1, 120], [120, 2, 300], [299, 2, 300], [300, 3, 600], [599, 3, 600],
    [600, 4, 1200], [1199, 4, 1200], [1200, 5, 1200], [1201, 5, 1200],
  ]) {
    await createSession(api, token, id, { actualSeconds: (minutes - previous) * 60 });
    previous = minutes;
    const { planetStage } = (await api('GET', '/stats/summary', { token })).body.summary;
    assert.equal(planetStage.level, level);
    assert.equal(planetStage.nextLevelMinutes, target);
  }
});

test('seed rolls back a partial fixture and preserves edits on later runs', async t => {
  const { seedDemo } = await import('../src/seed.mjs');
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TRIGGER fail_seed BEFORE INSERT ON sessions
    WHEN NEW.status = 'interrupted' BEGIN SELECT RAISE(ROLLBACK, 'seed failure'); END`);
  assert.throws(() => seedDemo(db, new Date(fixedDate)), /seed failure/);
  for (const table of ['users', 'subjects', 'sessions']) {
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n, 0);
  }
  db.exec('DROP TRIGGER fail_seed');
  assert.equal(seedDemo(db, new Date(fixedDate)), true);
  db.exec("UPDATE sessions SET note = 'edited'");
  assert.equal(seedDemo(db, new Date('2027-01-01T00:00:00Z')), false);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE note = 'edited'").get().n, 6);
});

test('database enforces foreign keys and has indexes for owner, time and cascades', t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
  assert.equal(db.prepare('PRAGMA busy_timeout').get().timeout, 5000);
  for (const [index, columns] of [
    ['subjects_by_user', ['user_id']],
    ['sessions_by_user_date', ['user_id', 'started_at']],
    ['sessions_by_subject_user', ['subject_id', 'user_id']],
  ]) {
    assert.deepEqual(db.prepare('SELECT name FROM pragma_index_info(?) ORDER BY seqno').all(index)
      .map(row => row.name), columns);
  }
});

function temporaryDatabase(t) {
  const dir = mkdtempSync(new URL('../.api-test-', import.meta.url));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'test.db');
}

async function seedConcurrently(path, processes) {
  const script = fileURLToPath(new URL('../src/seed.mjs', import.meta.url));
  const exits = Array.from({ length: processes }, () => {
    const child = spawn(process.execPath, [script], {
      env: { ...process.env, DB_PATH: path }, timeout: 10000, stdio: ['ignore', 'ignore', 'inherit'],
    });
    return once(child, 'exit');
  });
  for (const result of await Promise.all(exits)) assert.deepEqual(result, [0, null]);
}

test('concurrent first starts can initialize WAL and seed a new database', async t => {
  const path = temporaryDatabase(t);
  await seedConcurrently(path, 5);
  const db = openDatabase(path);
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n, 4);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 6);
  } finally {
    db.close();
  }
});

test('WAL readers see committed snapshots and concurrent seeds create one fixture', async t => {
  const path = temporaryDatabase(t);
  const db = openDatabase(path);
  const reader = openDatabase(path);
  try {
    assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
    const count = reader.prepare('SELECT COUNT(*) AS n FROM users');
    reader.exec('BEGIN');
    assert.equal(count.get().n, 0);
    await seedConcurrently(path, 3);
    assert.equal(count.get().n, 0);
    reader.exec('COMMIT');
    assert.equal(count.get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n, 4);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 6);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    reader.close();
    db.close();
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  test(signal + ' cleanly closes the HTTP listener and SQLite database', { timeout: 15000 }, async t => {
    const path = temporaryDatabase(t);
    const child = spawn(process.execPath, [fileURLToPath(new URL('../src/server.mjs', import.meta.url))], {
      env: { ...process.env, DB_PATH: path, NODE_ENV: 'test', PORT: '0', JWT_SECRET: 'integration-test' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    t.after(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    });
    const exit = once(child, 'exit');
    const [line] = await Promise.race([once(child.stdout, 'data'), exit]);
    const port = /listening on port (\d+)/.exec(String(line))?.[1];
    assert.ok(port, 'server must start before shutdown');
    const response = await fetch('http://127.0.0.1:' + port + '/api/health');
    assert.equal((await response.json()).status, 'ok');
    assert.equal(existsSync(path + '-wal'), true);
    child.kill(signal);
    assert.deepEqual(await exit, [0, null]);
    assert.equal(existsSync(path + '-wal'), false);
  });
}

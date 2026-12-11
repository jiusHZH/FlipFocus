import { createApp } from './app.mjs';
import { openDatabase } from './db.mjs';
import { seedDemo } from './seed.mjs';

const port = Number(process.env.PORT ?? 4000);
const db = openDatabase();
if (process.env.NODE_ENV !== 'test') seedDemo(db);
const server = createApp({ db }).listen(port, () => {
  console.log(`FlipFocus API listening on port ${server.address().port}`);
});

function shutdown() {
  server.close(() => db.close());
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

import { createApp } from './app.mjs';
import { openDatabase } from './db.mjs';
import { seedDemo } from './seed.mjs';

const port = Number(process.env.PORT ?? 4000);
const db = openDatabase();
let server;
try {
  const app = createApp({ db });
  if (process.env.NODE_ENV !== 'test') seedDemo(db);
  server = app.listen(port, error => {
    if (error) {
      db.close();
      console.error('FlipFocus API failed to listen.', error.code);
      process.exitCode = 1;
      return;
    }
    console.log(`FlipFocus API listening on port ${server.address().port}`);
  });
} catch (error) {
  db.close();
  throw error;
}

let closing = false;
function shutdown() {
  if (closing || !server.listening) return;
  closing = true;
  const deadline = setTimeout(() => server.closeAllConnections(), 10_000);
  deadline.unref();
  server.close(() => {
    clearTimeout(deadline);
    db.close();
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

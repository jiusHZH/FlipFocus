import { createApp } from './app.mjs';
import { openDatabase } from './db.mjs';

const port = Number(process.env.PORT ?? 4000);
const db = openDatabase();
const server = createApp({ db }).listen(port, () => {
  console.log(`FlipFocus API listening on port ${server.address().port}`);
});

function shutdown() {
  server.close(() => db.close());
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

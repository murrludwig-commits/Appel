import { resolve } from 'node:path';
import { openDb } from './db.ts';
import { createApp } from './app.ts';
const port = Number(process.env.PORT ?? 8787), file = resolve(process.env.DB_FILE ?? 'data/flagship.db');
const db = openDb(file); const app = createApp(db, { dist: resolve('dist'), secure: process.env.COOKIE_SECURE === '1' });
app.listen(port, () => console.log(`Flagship läuft auf http://localhost:${port} (Datenbank: ${file})`));
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { app.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 2000).unref(); });

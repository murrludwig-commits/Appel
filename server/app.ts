import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const SESSION = 30 * 864e5, MAX_BODY = 12 * 1024 * 1024, KEEP = 8, BACKUP_EVERY = 10 * 60e3;
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
class Http extends Error { code: number; extra?: object; constructor(code: number, msg: string, extra?: object) { super(msg); this.code = code; this.extra = extra; } }
interface SaveRow { id: string; title: string; info: string; rev: number; updated: number; data: Uint8Array }

export function createApp(db: DatabaseSync, opts: { dist?: string; secure?: boolean } = {}): Server {
  const hits = new Map<string, { n: number; t: number }>();
  const limit = (key: string, max: number, ms: number) => { const now = Date.now(); if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > 36e5) hits.delete(k); const h = hits.get(key); if (!h || now - h.t > ms) hits.set(key, { n: 1, t: now }); else if (++h.n > max) throw new Http(429, 'Zu viele Versuche. Bitte warte einige Minuten.'); };
  const sha = (t: string) => createHash('sha256').update(t).digest();
  const body = async (req: IncomingMessage, max = MAX_BODY): Promise<Record<string, unknown>> => { const parts: Buffer[] = []; let n = 0; for await (const c of req) { n += (c as Buffer).length; if (n > max) throw new Http(413, 'Die Daten sind zu groß.'); parts.push(c as Buffer); } try { const v = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; return v; } catch { throw new Http(400, 'Ungültige Anfrage.'); } };
  const cookie = (v: string, age: number) => `fs_session=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${opts.secure ? '; Secure' : ''}`;
  const token = (req: IncomingMessage) => /(?:^|;\s*)fs_session=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const user = (req: IncomingMessage): { id: number; name: string } => { const t = token(req); const u = t && db.prepare('SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').get(sha(t), Date.now()); if (!u) throw new Http(401, 'Bitte melde dich an.'); return u as { id: number; name: string }; };
  const login = (res: ServerResponse, id: number) => { const t = randomBytes(32).toString('hex'); db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now()); db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(t), id, Date.now() + SESSION); res.setHeader('Set-Cookie', cookie(t, SESSION / 1000)); };
  const json = (res: ServerResponse, v: unknown, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
  const meta = (r: SaveRow) => ({ id: r.id, title: r.title, info: JSON.parse(r.info), rev: r.rev, updated: r.updated });

  async function api(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
    const m = req.method ?? 'GET', ip = req.socket.remoteAddress ?? '';
    if (m !== 'GET') { const o = req.headers.origin; if (o && new URL(o).host !== req.headers.host) throw new Http(403, 'Fremde Herkunft abgelehnt.'); }
    if (path === '/api/health') return json(res, { ok: true });
    if (path === '/api/register' && m === 'POST') { limit('r' + ip, 10, 36e5); const b = await body(req, 4096), name = String(b.name ?? '').trim(), pw = String(b.password ?? ''); if (!/^[\p{L}\p{N}_.\- ]{3,24}$/u.test(name)) throw new Http(400, 'Der Name braucht 3 bis 24 Zeichen (Buchstaben, Ziffern, Punkt, Strich).'); if (pw.length < 8 || pw.length > 200) throw new Http(400, 'Das Passwort braucht mindestens 8 Zeichen.'); const salt = randomBytes(16), h = await kdf(pw, salt, 64); if (db.prepare('SELECT 1 FROM users WHERE name = ?').get(name)) throw new Http(409, 'Dieser Name ist vergeben.'); const r = db.prepare('INSERT INTO users (name, salt, hash, created) VALUES (?, ?, ?, ?)').run(name, salt, h, Date.now()); login(res, Number(r.lastInsertRowid)); return json(res, { name }, 201); }
    if (path === '/api/login' && m === 'POST') { const b = await body(req, 4096), name = String(b.name ?? '').trim(); limit('l' + ip, 30, 9e5); limit('n' + name.toLowerCase(), 10, 9e5); const u = db.prepare('SELECT * FROM users WHERE name = ?').get(name) as { id: number; name: string; salt: Uint8Array; hash: Uint8Array } | undefined; const h = await kdf(String(b.password ?? '').slice(0, 200), Buffer.from(u?.salt ?? new Uint8Array(16)), 64); if (!u || !timingSafeEqual(h, Buffer.from(u.hash))) throw new Http(401, 'Name oder Passwort stimmt nicht.'); login(res, u.id); return json(res, { name: u.name }); }
    if (path === '/api/logout' && m === 'POST') { const t = token(req); if (t) db.prepare('DELETE FROM sessions WHERE token = ?').run(sha(t)); res.setHeader('Set-Cookie', cookie('', 0)); return json(res, { ok: true }); }
    if (path === '/api/errors' && m === 'POST') { limit('e' + ip, 30, 36e5); const b = await body(req, 16384); db.prepare('INSERT INTO errors (created, message, stack, info) VALUES (?, ?, ?, ?)').run(Date.now(), String(b.message ?? '').slice(0, 500), String(b.stack ?? '').slice(0, 4000), String(b.info ?? '').slice(0, 500)); db.exec('DELETE FROM errors WHERE n <= (SELECT MAX(n) - 1000 FROM errors)'); return json(res, { ok: true }, 201); }
    const u = user(req); if (path === '/api/me') return json(res, { name: u.name });
    if (path === '/api/saves' && m === 'GET') return json(res, (db.prepare('SELECT id, title, info, rev, updated FROM saves WHERE user_id = ? ORDER BY updated DESC').all(u.id) as unknown as SaveRow[]).map(meta));
    const x = /^\/api\/saves\/([\w-]{1,40})(?:\/(backups)(?:\/(\d+))?)?$/.exec(path); if (!x) throw new Http(404, 'Nicht gefunden.'); const id = x[1]!; const row = db.prepare('SELECT * FROM saves WHERE user_id = ? AND id = ?').get(u.id, id) as unknown as SaveRow | undefined;
    if (x[2]) { if (!row) throw new Http(404, 'Spielstand nicht gefunden.'); if (!x[3]) return json(res, (db.prepare('SELECT n, rev, title, info, created FROM backups WHERE user_id = ? AND save_id = ? ORDER BY n DESC').all(u.id, id) as { info: string }[]).map(b => ({ ...b, info: JSON.parse(b.info) }))); const b = db.prepare('SELECT data FROM backups WHERE user_id = ? AND save_id = ? AND n = ?').get(u.id, id, Number(x[3])) as { data: Uint8Array } | undefined; if (!b) throw new Http(404, 'Sicherung nicht gefunden.'); return json(res, { data: JSON.parse(gunzipSync(b.data).toString('utf8')) }); }
    if (m === 'GET') { if (!row) throw new Http(404, 'Spielstand nicht gefunden.'); return json(res, { ...meta(row), data: JSON.parse(gunzipSync(row.data).toString('utf8')) }); }
    if (m === 'DELETE') { db.prepare('DELETE FROM saves WHERE user_id = ? AND id = ?').run(u.id, id); return json(res, { ok: true }); }
    if (m === 'PUT') {
      const b = await body(req), d = b.data as Record<string, unknown> | undefined; if (!d || typeof d !== 'object' || typeof d.v !== 'number' || d.id !== id) throw new Http(400, 'Der Spielstand ist unvollständig.'); if (!row && (db.prepare('SELECT COUNT(*) c FROM saves WHERE user_id = ?').get(u.id) as { c: number }).c >= 20) throw new Http(409, 'Höchstens 20 Spielstände je Konto.');
      const cur = db.prepare('SELECT rev FROM saves WHERE user_id = ? AND id = ?').get(u.id, id) as { rev: number } | undefined; if (cur && b.rev !== cur.rev && !b.force) throw new Http(409, 'Auf dem Server liegt ein neuerer Stand.', { rev: cur.rev }); const data = gzipSync(JSON.stringify(d)), title = String(b.title ?? 'Spielstand').slice(0, 60), info = JSON.stringify(b.info ?? {}).slice(0, 500), now = Date.now(), rev = (cur?.rev ?? 0) + 1;
      db.exec('BEGIN IMMEDIATE'); try {
        if (row) { const last = db.prepare('SELECT created FROM backups WHERE user_id = ? AND save_id = ? ORDER BY n DESC LIMIT 1').get(u.id, id) as { created: number } | undefined; if (!last || now - last.created > BACKUP_EVERY || b.force) { db.prepare('INSERT INTO backups (user_id, save_id, rev, title, info, data, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(u.id, id, row.rev, row.title, row.info, row.data, now); db.prepare('DELETE FROM backups WHERE user_id = ? AND save_id = ? AND n NOT IN (SELECT n FROM backups WHERE user_id = ? AND save_id = ? ORDER BY n DESC LIMIT ?)').run(u.id, id, u.id, id, KEEP); } }
        db.prepare('INSERT INTO saves VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, id) DO UPDATE SET title = excluded.title, info = excluded.info, rev = excluded.rev, data = excluded.data, updated = excluded.updated').run(u.id, id, title, info, rev, data, now); db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; } return json(res, { rev, updated: now });
    }
    throw new Http(405, 'Nicht erlaubt.');
  }
  async function file(res: ServerResponse, path: string): Promise<void> {
    if (!opts.dist) throw new Http(404, 'Nicht gefunden.'); const root = resolve(opts.dist); let f = normalize(join(root, path)); if (f !== root && !f.startsWith(root + sep)) throw new Http(404, 'Nicht gefunden.');
    if (!(await stat(f).then(s => s.isFile(), () => false))) { if (extname(f)) throw new Http(404, 'Nicht gefunden.'); f = join(root, 'index.html'); } const d = await readFile(f).catch(() => { throw new Http(503, 'Die App ist noch nicht gebaut. Führe zuerst „npm run build“ aus.'); });
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] ?? 'application/octet-stream', 'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : path.startsWith('/assets3d/') ? 'public, max-age=86400' : 'no-cache', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'" }); res.end(d);
  }
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin');
    void (async () => { try { const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); await (path.startsWith('/api/') ? api(req, res, path) : file(res, path)); } catch (e) { const h = e instanceof Http ? e : e instanceof URIError || e instanceof TypeError ? new Http(400, 'Ungültige Anfrage.') : null; if (!h) console.error(new Date().toISOString(), req.method, req.url, e); if (!res.headersSent) json(res, { error: h?.message ?? 'Interner Fehler.', ...h?.extra }, h?.code ?? 500); else res.end(); } })();
  });
}

import { useEffect, useReducer } from 'preact/hooks';
import type { GameState } from '../sim/types.ts';
import { run, type A, type ActionName, type Res } from '../sim/actions.ts';
import { isFree } from '../sim/core.ts';
import { advance } from '../sim/engine.ts';
import { migrate, newGame, type NewGame } from '../sim/newgame.ts';
import { ApiError, api, metaOf, putSave } from './storage.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
interface Settings { quality: Quality; theme: 'auto' | 'light' | 'dark'; favs: string[]; tiles: string[]; seenIntro: boolean; sound: boolean }
const DEF: Settings = { quality: 'auto', theme: 'auto', favs: ['products', 'store', 'production'], tiles: ['cash', 'profit', 'units', 'value'], seenIntro: false, sound: true };
const read = (): Settings => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('flagship:settings') ?? '{}') }; } catch { return { ...DEF }; } };
const readRev = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem('flagship:rev') ?? '{}'); } catch { return {}; } };
export interface Toast { id: number; ok: boolean; text: string }
/** Spielstunden pro echter Sekunde */
export const SPEEDS: [number, string, string][] = [[1 / 3600, 'Echtzeit', 'Eine Sekunde ist eine Sekunde.'], [0.1, 'Store-Tempo', 'Ein Tag dauert vier Minuten.'], [3, 'Normal', 'Ein Tag dauert 8 Sekunden.'], [12, 'Schnell', 'Ein Tag dauert 2 Sekunden.'], [48, 'Zeitraffer', 'Zwei Tage pro Sekunde.']];

class App {
  game: GameState | null = null; settings = read(); toasts: Toast[] = []; page = 'dashboard'; arg = ''; user: string | null = null; cloudRev: Record<string, number> = readRev(); cloudState: 'off' | 'ok' | 'error' | 'conflict' = 'off'; saveError = ''; lastSave = 0;
  private subs = new Set<() => void>(); private n = 0; private last = 0; private dirty = false; private timer = 0; private savedAt = 0; private saving = false; private cloudAt = 0; private cloudBusy = false;
  sub(f: () => void): () => void { this.subs.add(f); return () => this.subs.delete(f); }
  emit(): void { for (const f of this.subs) f(); }
  start(): void { if (this.timer) return; this.last = performance.now(); this.timer = window.setInterval(() => this.tick(), 50); document.addEventListener('visibilitychange', () => { if (document.hidden) void this.save(); }); window.addEventListener('pagehide', () => void this.save()); }
  private acc = 0;
  private tick(): void {
    const now = performance.now(), dt = Math.min(2, (now - this.last) / 1000); this.last = now; const g = this.game; if (!g) return;
    if (!g.paused && !g.bankrupt) { this.acc += dt * (g.speed || SPEEDS[2]![0]); /* Rechenzeit je Takt begrenzen, damit die Oberfläche flüssig bleibt */ const t0 = performance.now(); while (this.acc > 0 && performance.now() - t0 < 24) { const step = Math.min(this.acc, 1); advance(g, step); this.acc -= step; this.dirty = true; } if (this.acc > 48) this.acc = 48; }
    if (this.dirty && now - this.n > 260) { this.n = now; this.dirty = false; this.emit(); } if (now - this.savedAt > 30000 && !g.paused) { this.savedAt = now; void this.save(); }
  }
  act<K extends ActionName>(fn: K, ...args: Parameters<(typeof A)[K]> extends [GameState, ...infer R] ? R : never): Res { if (!this.game) return { ok: false, msg: '' }; const r = run(this.game, fn, args as unknown[]); if (r.msg && r.msg !== 'Gespeichert.' && r.msg !== 'Linie aktualisiert.') this.toast(r.msg, r.ok); else if (!r.ok) this.toast(r.msg, false); this.emit(); return r; }
  /** Wie act, aber ohne Meldung. Für Regler, die laufend Werte ändern. */ quiet<K extends ActionName>(fn: K, ...args: unknown[]): Res { if (!this.game) return { ok: false, msg: '' }; const r = run(this.game, fn, args); if (!r.ok) this.toast(r.msg, false); this.emit(); return r; }
  exec(c: { fn: ActionName; args: unknown[] }): Res { const r = run(this.game!, c.fn, c.args); this.toast(r.msg, r.ok); this.emit(); return r; }
  /** Merkt sich dauerhaft, auf welchem Serverstand der lokale Spielstand aufbaut. */
  setRev(id: string, rev: number): void { this.cloudRev[id] = rev; try { localStorage.setItem('flagship:rev', JSON.stringify(this.cloudRev)); } catch { /* dann fragt die App beim nächsten Start einmal nach */ } }
  toast(text: string, ok = true): void { const t = { id: Math.random(), ok, text }; this.toasts = [...this.toasts.slice(-2), t]; this.emit(); setTimeout(() => { this.toasts = this.toasts.filter(x => x !== t); this.emit(); }, ok ? 3800 : 5500); }
  go(page: string, arg = ''): void { this.page = page; if (this.game && isFree(this.game)) { /* Im Studio läuft die Zeit nur, solange der Store zu sehen ist. */ this.game.speed = 0.1; this.game.paused = page !== 'store'; } this.arg = arg; this.emit(); document.querySelector('main')?.scrollTo(0, 0); }
  set(p: Partial<Settings>): void { this.settings = { ...this.settings, ...p }; try { localStorage.setItem('flagship:settings', JSON.stringify(this.settings)); } catch { /* ohne Speicher gelten Einstellungen nur für diese Sitzung */ } this.theme(); this.emit(); }
  theme(): void { if (this.settings.theme !== 'auto') document.documentElement.dataset.theme = this.settings.theme; else if (document.documentElement.dataset.own) delete document.documentElement.dataset.theme; if (this.settings.theme !== 'auto') document.documentElement.dataset.own = '1'; }
  create(o: NewGame): void { this.game = newGame(o); this.game.cash = 0; run(this.game, 'setMoney', [0]); this.game.speed = 0.1; this.acc = 0; this.page = 'products'; void this.save(); this.emit(); }
  load(raw: unknown): void { const g = migrate(raw); g.paused = true; /* Stände aus der Zeit vor dem Studio starten ohne Geld */ if (g.money === undefined || g.money < 2) run(g, 'setMoney', [g.money ?? 0]); this.game = g; this.acc = 0; this.page = isFree(g) ? 'products' : 'dashboard'; this.arg = ''; this.emit(); }
  async quit(): Promise<void> { await this.save(); this.game = null; this.emit(); }
  setSpeed(v: number): void { const g = this.game; if (!g || g.bankrupt || (isFree(g) && this.page !== 'store')) return; if (v === 0) g.paused = !g.paused; else { g.speed = v; g.paused = false; } this.emit(); }
  async save(): Promise<void> { const g = this.game; if (!g || this.saving) return; this.saving = true; try { await putSave(g); this.saveError = ''; this.lastSave = Date.now(); } catch (e) { this.saveError = e instanceof Error ? e.message : 'Speichern fehlgeschlagen'; } finally { this.saving = false; } if (this.user && Date.now() - this.cloudAt > 55000) await this.cloudSave(); }
  async cloudSave(force = false): Promise<void> { const g = this.game; if (!g || !this.user || this.cloudBusy) return; this.cloudBusy = true; this.cloudAt = Date.now(); try { const m = metaOf(g), r = await api<{ rev: number }>(`/saves/${g.id}`, 'PUT', { data: g, title: m.title, info: m.info, rev: this.cloudRev[g.id] ?? 0, force }); this.setRev(g.id, r.rev); this.cloudState = 'ok'; } catch (e) { this.cloudState = e instanceof ApiError && e.code === 409 ? 'conflict' : 'error'; if (e instanceof ApiError && e.code === 401) { this.user = null; this.cloudState = 'off'; } } finally { this.cloudBusy = false; } this.emit(); }
}
export const app = new App();
export function useApp(): App { const [, f] = useReducer((x: number) => x + 1, 0); useEffect(() => app.sub(() => f(0)), []); return app; }
export const useGame = (): GameState => useApp().game!;
/** Fehlerprotokoll: lokal in der Konsole, mit Server zusätzlich zentral. */
export function installErrorLog(): void { const send = (message: string, stack?: string) => { if (__OFFLINE__) return; void fetch('/api/errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, stack, info: app.page }) }).catch(() => undefined); }; window.addEventListener('error', e => send(e.message, (e.error as Error | undefined)?.stack)); window.addEventListener('unhandledrejection', e => send(String((e.reason as Error)?.message ?? e.reason), (e.reason as Error)?.stack)); }

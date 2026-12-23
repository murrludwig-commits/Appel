import type { Cat, Dept, Employee, GameState, Note, Product } from './types.ts';
import { CATS, CONTENT_LIMIT, LEDGER, LEVELS, SHIP_LEVELS, TRAITS } from './catalog.ts';
import { clamp } from './rng.ts';

export const EPOCH = Date.UTC(2027, 0, 1);
export const dayOf = (s: { hour: number }) => Math.floor(s.hour / 24);
export const dateOf = (day: number) => new Date(EPOCH + day * 864e5);
export const fmtDate = (day: number) => dateOf(day).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
export const num = (n: number) => nf.format(Math.round(n));
export function money(n: number, short = true): string {
  const a = Math.abs(n), g = n < 0 ? '−' : ''; const f = (v: number, d: number) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  if (short && a >= 1e9) return `${g}${f(a / 1e9, 2)} Mrd. €`; if (short && a >= 1e6) return `${g}${f(a / 1e6, a >= 1e8 ? 0 : 1)} Mio. €`; if (short && a >= 1e5) return `${g}${f(a / 1e3, 0)} Tsd. €`;
  return `${g}${f(a, a < 100 && a % 1 ? 2 : 0)} €`;
}

/** Freies Gestalten: Alles ist erlaubt, sofort fertig und kostet nichts. */
export const isFree = (s: { money?: number }) => (s.money ?? 2) < 2;
export const showsMoney = (s: { money?: number }) => (s.money ?? 2) > 0;
/** Bucht einen Betrag. Das Hauptbuch trennt Zahlungsstrom und Gewinnwirkung (z. B. Lageraufbau gegen Wareneinsatz). */
export function book(s: GameState, key: string, amount: number): void {
  if (!Number.isFinite(amount) || amount === 0) return; const L = LEDGER[key]!; const v = amount * L.sign; if (isFree(s)) { if (!s.money || L.sign < 0 || v < 0) return; if (L.cash) s.earned = (s.earned ?? 0) + v; }
  s.ledger[key] = (s.ledger[key] ?? 0) + v; if (L.cash) s.cash += v; if (L.pnl) s.quarterProfit += v;
}
export function note(s: GameState, level: Note['level'], area: string, text: string): void {
  s.notes.unshift({ id: s.nextId++, day: dayOf(s), level, area, text, read: false }); if (s.notes.length > CONTENT_LIMIT.notes) s.notes.length = CONTENT_LIMIT.notes;
}
export const product = (s: GameState, id: string | null | undefined) => s.products.find(p => p.id === id);
export const priceIn = (p: Product, m: string) => (p.prices[m] ?? p.price) * (1 - p.discount / 100);

export function empOutput(e: Employee): number {
  if (e.training > 0) return 0; const t = TRAITS[e.trait]; return (e.skill / 50) * (0.55 + 0.45 * e.sat / 70) * Math.pow(e.hours / 40, 0.8) * (1 + e.level * 0.13) * (t?.out ?? 1);
}
export const deptStaff = (s: GameState, d: Dept) => s.staff.filter(e => e.dept === d);
export function budgetFactor(s: GameState, d: Dept): number { const pay = s.staff.reduce((a, e) => a + (e.dept === d ? e.salary : 0), 0); return clamp(0.8 + 0.3 * Math.log2(1 + (s.depts[d].budget) / (pay * 0.5 + 4000)), 0.8, 2.2); }
function rawOut(s: GameState, d: Dept): number { let o = 0, lead = 0; for (const e of s.staff) if (e.dept === d) { o += empOutput(e); if (e.lead) lead = Math.max(lead, e.skill); } return o * (1 + lead / 700) * budgetFactor(s, d); }
/** Tagesleistung einer Abteilung. 1 ≈ eine eingearbeitete Fachkraft. */
const outCache = new WeakMap<GameState, { k: string; v: Partial<Record<Dept, number>> }>();
export function deptOut(s: GameState, d: Dept): number {
  const k = `${Math.floor(s.hour)}|${s.staff.length}`; let c = outCache.get(s); if (!c || c.k !== k) { c = { k, v: {} }; outCache.set(s, c); } return c.v[d] ??= computeOut(s, d);
}
/** Nach Personaländerungen innerhalb derselben Stunde aufrufen. */
export const resetOut = (s: GameState) => { outCache.delete(s); };
function computeOut(s: GameState, d: Dept): number { return d === 'exec' ? rawOut(s, d) : rawOut(s, d) * (1 + Math.min(0.3, rawOut(s, 'exec') * 0.05)); }
export const levelName = (e: Employee) => LEVELS[e.level] ?? LEVELS[0]!;

export const debt = (s: GameState) => s.loans.reduce((a, l) => a + l.left, 0);
export function annualised(s: GameState): { rev: number; profit: number } { const m = s.months.slice(-6); if (!m.length) return { rev: 0, profit: 0 }; const f = 12 / m.length; return { rev: m.reduce((a, x) => a + x.revenue, 0) * f, profit: m.reduce((a, x) => a + x.profit, 0) * f }; }
export function valuation(s: GameState): number { const a = annualised(s); const ip = s.tech.length * 250e3 + s.patents.length * 300e3 + s.components.filter(c => c.status === 'ready').length * 120e3; return Math.max(1e6, s.cash + s.assets * 0.7 + s.invValue * 0.7 - debt(s) + ip + a.rev * 0.7 + Math.max(0, a.profit) * 7 + s.rep * 40e3); }
export const creditLine = (s: GameState) => 1.5e6 + valuation(s) * 0.06;
export function maxLoan(s: GameState): number { return Math.max(0, valuation(s) * 0.45 - debt(s)); }
export function loanRate(s: GameState): number { return clamp(0.075 + debt(s) / Math.max(1e6, valuation(s)) * 0.09 - Math.min(0.025, deptOut(s, 'fin') * 0.004) + (s.econ.idx < 0.95 ? 0.015 : 0), 0.03, 0.18); }

export const stockCap = (s: GameState) => 20000 + s.warehouses.length * 80000;
export function shipCapacity(s: GameState): number { return Math.round(400 + deptOut(s, 'log') * 900 + s.warehouses.length * 2500); }
export function shipDays(s: GameState, region: string, base: number): number { return Math.max(1, Math.round(base * (s.warehouses.includes(region) ? 0.4 : 1) * SHIP_LEVELS[s.shipLevel]!.speed)); }
export function season(cat: Cat, day: number): number { const d = day % 365; const x = Math.exp(-Math.pow((d - 345) / 28, 2)) * 2.4 + Math.exp(-Math.pow((d - 262) / 22, 2)) * 0.6 - 0.25; return 1 + CATS[cat].season * x; }
/** Verkäufe der letzten 30 Tage */
export const sold30 = (p: { soldDays: number[] }) => p.soldDays.slice(-30).reduce((a, b) => a + b, 0);
export const isSelling = (p: Product) => p.status === 'live';
export const variantPrice = (cat: Cat, base: number, stor: number) => { const steps = Math.max(0, Math.log2(stor / Math.max(1, base))); return Math.round(steps * CATS[cat].ref.price * 0.16 / 10) * 10; };

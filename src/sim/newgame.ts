import type { Dept, GameState, Kind } from './types.ts';
import { DEPT_KEYS, KIND_KEYS, MARKETS, MARKET_KEYS } from './catalog.ts';
import { makeApplicant, makeEmployee } from './company.ts';
import { makeCompetitors, makePerson } from './market.ts';
import { valuation, note } from './core.ts';

export const VERSION = 1;
export const DIFFICULTY: Record<string, { name: string; cash: number; aware: number; text: string }> = { easy: { name: 'Entspannt', cash: 60e6, aware: 0.06, text: '60 Mio. € Startkapital und ein bekannter Name.' }, normal: { name: 'Ausgewogen', cash: 25e6, aware: 0.03, text: '25 Mio. € Startkapital.' }, hard: { name: 'Fordernd', cash: 10e6, aware: 0.015, text: '10 Mio. €, kaum Bekanntheit.' } };
export interface NewGame { company: string; founder: string; color: string; difficulty: string; seed?: number }
export function newGame(o: NewGame): GameState {
  const D = DIFFICULTY[o.difficulty] ?? DIFFICULTY.normal!, seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0; const company = o.company.trim().slice(0, 24) || 'Aurelis';
  const s: GameState = {
    v: VERSION, id: `g${seed.toString(36)}${Date.now().toString(36)}`, company, founder: o.founder.trim().slice(0, 30) || 'Gründung', logo: company[0]!.toUpperCase(), color: o.color, seed, rng: seed, hour: 8, speed: 0, paused: true, difficulty: o.difficulty in DIFFICULTY ? o.difficulty : 'normal', nextId: 1,
    cash: D.cash, assets: 0, invValue: 0, ledger: {}, months: [], cashDays: [D.cash], revDays: [0], loans: [], equity: 100, taxLoss: 0, quarterProfit: 0, overdraftDays: 0, bankrupt: false,
    tech: [], research: { active: null, done: 0, queue: [] }, custom: [], patents: [], branch: {}, components: [], products: [], stock: {}, unitCost: {}, staff: [], applicants: [], depts: Object.fromEntries(DEPT_KEYS.map(d => [d, { budget: ({ rnd: 20000, hw: 20000, sw: 10000, mkt: 8000 } as Partial<Record<Dept, number>>)[d] ?? 3000, target: 0 }])) as GameState['depts'],
    factories: [{ id: 'f0', name: 'Werk Eins', market: 'de', halls: 1, lines: [{ id: 'l0', name: 'Linie 1', type: 'manual', condition: 100, productId: null, targetStock: 1000, retool: 0, made: 0, today: 0, on: true }, { id: 'l1', name: 'Linie 2', type: 'manual', condition: 100, productId: null, targetStock: 1000, retool: 0, made: 0, today: 0, on: true }], workers: 28, qc: 2, maint: 4500, wage: 3600, ready: 0, made: 0, scrap: 0, spend: 0, auto: false }], cm: [],
    supply: Object.fromEntries(KIND_KEYS.map(k => [k, { price: 1, avail: 1, buffer: 10 }])) as GameState['supply'], bufferDays: 10, shipments: [], warehouses: [], shipLevel: 'std',
    markets: Object.fromEntries(MARKET_KEYS.map(m => [m, { open: m === 'de', aware: m === 'de' ? D.aware : 0.003, local: m === 'de', fx: MARKETS[m]!.fx, rep: 50, units: 0, revenue: 0 }])), shops: [], comps: [], econ: { idx: 1, phase: 'Stabil', until: 240, growth: 1 }, trends: {}, events: [], campaigns: [], rep: 50, shares: {}, shareHist: [],
    os: [], services: {}, serviceDev: null, apps: [], thirdApps: 0, tickets: [], backlog: 0, ticketStats: { solved: 0, wait: 0, sat: 80 }, policy: { warranty: 2, goodwill: 1 }, spares: 0, people: [],
    store: { name: `${company} Flagship`, floors: 1, size: 0, mats: { floor: 'terrazzo', wall: 'plaster', accent: o.color }, light: 'day', open: [10, 20], staff: 3, visitsToday: 0, buysToday: 0, revToday: 0, visits: [], hist: [], seq: 0, furniture: [
      { id: 'fu0', type: 'hero', x: 0, z: 2.2, rot: 0, floor: 0, products: [null] }, { id: 'fu1', type: 'table', x: -4.6, z: 0.5, rot: 0, floor: 0, products: [null, null, null, null] }, { id: 'fu2', type: 'table', x: 4.6, z: 0.5, rot: 0, floor: 0, products: [null, null, null, null] }, { id: 'fu3', type: 'counter', x: 0, z: -4.4, rot: 0, floor: 0, products: [] }, { id: 'fu4', type: 'shelf', x: -5.4, z: -6.7, rot: 0, floor: 0, products: [null, null, null, null, null, null] }, { id: 'fu5', type: 'screen', x: 0, z: -6.8, rot: 0, floor: 0, products: [null] }, { id: 'fu6', type: 'tree', x: 7.6, z: 5, rot: 0, floor: 0, products: [] }, { id: 'fu7', type: 'plant', x: -8, z: 5.6, rot: 0, floor: 0, products: [] }, { id: 'fu8', type: 'bench', x: -6.4, z: 4.4, rot: 0, floor: 0, products: [] }] },
    bundles: [], myOrders: [], wish: [], auto: { prod: 'suggest', price: 'suggest', research: 'suggest', hr: 'suggest', marketing: 'suggest', service: 'suggest', software: 'suggest', finance: 'suggest', log: 'suggest' }, notes: [], keynotes: [], feedback: {}, stats: { units: 0, revenue: 0, customers: 0, day0: 0 },
  };
  const team: [Dept, number][] = [['rnd', 4], ['hw', 5], ['sw', 3], ['prod', 1], ['qc', 1], ['mkt', 2], ['sales', 2], ['service', 1], ['fin', 1], ['hr', 1], ['log', 1]]; for (const [d, n] of team) for (let i = 0; i < n; i++) s.staff.push(makeEmployee(s, d, 1.35));
  s.staff.unshift({ ...makeEmployee(s, 'exec', 1.7), name: s.founder, lead: true, level: 4, salary: 9000, sat: 80 }); for (let i = 0; i < 14; i++) s.applicants.push(makeApplicant(s)); s.comps = makeCompetitors(s); for (let i = 0; i < 40; i++) s.people.push(makePerson(s)); void valuation;
  note(s, 'info', 'Start', `Willkommen bei ${company}. Entwirf dein erstes Produkt, stelle es her und bringe es in den Store.`); return s;
}
/** Hebt alte Spielstände schrittweise auf die aktuelle Version. Unbekannte neuere Versionen werden abgelehnt. */
const STEPS: Record<number, (s: Record<string, unknown>) => void> = { 0: s => { s.v = 1; } };
export function migrate(raw: unknown): GameState {
  if (!raw || typeof raw !== 'object') throw new Error('Der Spielstand ist leer oder beschädigt.'); const s = raw as Record<string, unknown>; let v = Number(s.v ?? 0); if (v > VERSION) throw new Error('Der Spielstand stammt aus einer neueren Version des Spiels.');
  while (v < VERSION) { STEPS[v]!(s); v++; s.v = v; } const g = s as unknown as GameState; if (!Array.isArray(g.products) || typeof g.cash !== 'number' || !g.store?.furniture || !Array.isArray(g.staff)) throw new Error('Dem Spielstand fehlen wichtige Daten.');
  for (const k of KIND_KEYS) g.supply[k as Kind] ??= { price: 1, avail: 1, buffer: 0 }; for (const m of MARKET_KEYS) g.markets[m] ??= { open: false, aware: 0.003, local: false, fx: MARKETS[m]!.fx, rep: 50, units: 0, revenue: 0 }; return g;
}

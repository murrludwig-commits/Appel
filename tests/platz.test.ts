import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { evaluate, roomOf } from '../src/sim/engineering.ts';
import { CAT_KEYS } from '../src/sim/catalog.ts';
import { bay, bayMax, baysFor, BAY_COUNTS, caseFor, resizeBays } from '../src/sim/rack.ts';
import { applyActions } from '../src/app/ai.ts';
import type { Cat, Kind } from '../src/sim/types.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
const make = (s: ReturnType<typeof free>, c: Cat) => { const id = run(s, 'createProduct', [c, 'Standard', '', '']).id!; return s.products.find(p => p.id === id)!.spec; };
describe('Mehr Platz, mehr Technik', () => {
  it('jedes Gerät fasst mehr, wenn es breiter, höher oder tiefer wird', () => { const s = free(); for (const c of CAT_KEYS) { const sp = make(s, c); if (sp.bays) { expect(baysFor(sp.w, sp.h)).toBe(sp.bays.length); expect(baysFor(sp.w * 1.5, sp.h)).toBeGreaterThan(sp.bays.length); expect(baysFor(sp.w, sp.h * 1.5)).toBeGreaterThan(sp.bays.length); expect(bayMax({ ...sp, d: sp.d * 1.5 }, 'gpu')).toBeGreaterThan(bayMax(sp, 'gpu')); continue; } const sum = (x: typeof sp) => Object.values(roomOf(s, x).fits).reduce((a, b) => a + b, 0), a = sum(sp); for (const k of ['w', 'h', 'd'] as const) expect(sum({ ...sp, [k]: sp[k] * 2 }), `${c} ${k}`).toBeGreaterThan(a >= 98 ? a - 1 : a); } });
  it('die angezeigte Anzahl passt wirklich hinein, eins mehr nicht', () => { const s = free(), sp = { ...make(s, 'phone'), d: 16 }, r = roomOf(s, sp); for (const [k, n] of Object.entries(r.fits) as [Kind, number][]) { const v = (m: number) => { const e = evaluate(s, { ...sp, more: { [k]: m } }).volume; return e.used <= e.avail + 1e-6; }; expect(v(n), k).toBe(true); if (n < 49) expect(v(n + 1), k).toBe(false); } const e = evaluate(s, { ...sp, wh: r.maxWh }).volume; expect(e.used).toBeCloseTo(e.avail, 3); });
  it('mehrfache Teile wirken: Laufzeit, Leistung, Kühlung', () => { const s = free(), sp = { ...make(s, 'phone'), d: 30 }, a = evaluate(s, sp), w = (more: object) => evaluate(s, { ...sp, more }); expect(w({ battery: 1 }).life / a.life).toBeCloseTo(2, 1); expect(w({ chip: 1, cooling: 1 }).bench.gpu).toBeGreaterThan(a.bench.gpu * 1.5); expect(w({ chip: 1 }).bench.single).toBe(a.bench.single); expect(w({ chip: 1, cooling: 3 }).throttle).toBeGreaterThan(w({ chip: 1 }).throttle); expect(w({})).toEqual(a); });
  it('Größenwechsel verliert keine belegten Einschübe', () => { for (const n of BAY_COUNTS) for (const c of ['server', 'tower'] as Cat[]) { const z = caseFor(n, c); if (c === 'server' || n <= 24) expect(baysFor(z.w, z.h), `${c} ${n}`).toBe(n); } expect(resizeBays([bay('cpu'), null, bay('ram'), bay('gpu')], 2).length).toBe(3); });
  it('die KI kann Teile mehrfach einbauen, und es passt', () => { const s = free(); s.wild = true; applyActions(s, [{ do: 'device', new: 'phone', set: { more: { battery: 2, chip: 999 } } }]); const sp = s.products.at(-1)!.spec; expect(sp.more).toMatchObject({ battery: 1, chip: 49 }); applyActions(s, [{ do: 'device', new: 'phone', set: { more: { battery: 2 } } }], {}, 'Handy mit zwei Akkus'); const p = s.products.at(-1)!.spec, v = evaluate(s, p).volume; expect(v.used).toBeLessThanOrEqual(v.avail); });
});

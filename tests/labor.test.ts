import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { CATS } from '../src/sim/catalog.ts';
import { bendLimit, runTest, safeDrop, SETUP, testsFor } from '../src/sim/lab.ts';
import type { Cat } from '../src/sim/types.ts';
const make = (c = 'phone') => { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createProduct', [c, 'Standard', '', '']).id!; return { s, p: s.products.find(p => p.id === id)! }; };
describe('Testlabor', () => {
  it('jede Geräteart liefert endliche Ergebnisse, und jeder Vorschlag lässt sich anwenden', () => { for (const c of Object.keys(CATS) as Cat[]) { const { s, p } = make(c); for (const t of testsFor(p.spec)) for (const o of [SETUP, { ...SETUP, height: 5, depth: 10, ambient: 45, use: 'game', force: 2000 }]) { const r = runTest(s, p.spec, t, o); expect(Number.isFinite(r.harm) && Number.isFinite(r.note) && r.harm >= 0 && r.harm <= 1, `${c} ${t}`).toBe(true); expect(r.facts.flat().join()).not.toMatch(/NaN|Infinity/); for (const tip of r.tips) { const m = make(c); const q = run(m.s, 'updateSpec', [m.p.id, tip.patch]); expect(q.ok, `${c} ${t} ${tip.text} ${q.msg}`).toBe(true); expect(runTest(m.s, m.p.spec, t, o).note, `${c} ${t} ${tip.text}`).toBeGreaterThanOrEqual(r.note); } } } });
  it('das normale Handy verhält sich wie ein echtes', () => { const { s, p } = make(); const d = safeDrop(s, p.spec); expect(d).toBeGreaterThan(0.6); expect(d).toBeLessThan(4); expect(safeDrop(s, p.spec, 'carpet')).toBeGreaterThan(d); const b = bendLimit(p.spec); expect(b).toBeGreaterThan(200); expect(b).toBeLessThan(1500); expect(bendLimit({ ...p.spec, d: p.spec.d / 2 })).toBeLessThan(b / 2); });
  it('Wasser: Schutzklasse entscheidet, der Vorschlag reicht aus', () => { const { s, p } = make(); const r = runTest(s, { ...p.spec, ip: 4 }, 'water', SETUP); expect(r.ok).toBe(false); expect(runTest(s, { ...p.spec, ...r.tips[0]!.patch }, 'water', SETUP).ok).toBe(true); });
});

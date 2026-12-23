import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { advance } from '../src/sim/engine.ts';
const game = (m: 0 | 1 | 2) => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); s.cash = 0; run(s, 'setMoney', [m]); return s; };
describe('Geldmodus', () => {
  it('ist ohne Geld kostenlos, sofort fertig und ausgestellt', () => {
    const s = game(0), r = run(s, 'createProduct', ['headset', 'Standard', '', '']); expect(r.ok).toBe(true); expect(run(s, 'startDev', [r.id]).ok).toBe(true); const p = s.products[0]!; expect(p.status).toBe('live'); expect(s.store.furniture.some(f => f.products.includes(p.id))).toBe(true); expect(run(s, 'updateSpec', [p.id, { corner: 9 }]).ok).toBe(true);
    advance(s, 24 * 60); expect(p.sold).toBeGreaterThan(0); expect(s.cash).toBe(0); expect(s.earned ?? 0).toBe(0); expect(s.store.visits.some(v => v.reason.includes('Budget') || v.reason.includes('Preis'))).toBe(false);
  });
  it('nimmt nur ein, wenn Ausgaben aus sind', () => {
    const s = game(1), r = run(s, 'createProduct', ['phone', 'Standard', '', '']); run(s, 'startDev', [r.id]); advance(s, 24 * 30); expect(s.earned!).toBeGreaterThan(0); expect(s.cash).toBeCloseTo(s.earned!); const c = s.cash; run(s, 'expandStore', ['size']); expect(s.cash).toBe(c);
  });
  it('rechnet mit Ausgaben wieder vollständig', () => { const s = game(1); run(s, 'setMoney', [2]); expect(s.cash).toBe(25e6); run(s, 'expandStore', ['size']); expect(s.cash).toBeLessThan(25e6); advance(s, 24 * 40); expect(Number.isFinite(s.cash)).toBe(true); });
});

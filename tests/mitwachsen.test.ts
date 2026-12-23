import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { coolDown, evaluate, getPart } from '../src/sim/engineering.ts';
import { CATS, CAT_KEYS } from '../src/sim/catalog.ts';
import { GEAR } from '../src/sim/gear.ts';
import { applyActions } from '../src/app/ai.ts';
import type { Cat } from '../src/sim/types.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
const make = (s: ReturnType<typeof free>, c: Cat) => { const id = run(s, 'createProduct', [c, 'Standard', '', '']).id!; return s.products.find(p => p.id === id)!; };
const errors = (s: ReturnType<typeof free>, p: ReturnType<typeof make>) => evaluate(s, p.spec).issues.filter(i => i.level === 'error').map(i => i.text);
describe('Gehäuse wächst mit', () => {
  it('kein Gerät meldet zu wenig Platz, egal wie klein es gezogen wird', () => { const s = free(); for (const c of CAT_KEYS) { const p = make(s, c); run(s, 'updateSpec', [p.id, { w: 1, h: 1, d: 1 }]); expect(errors(s, p), c).toEqual([]); } });
  it('die Uhr aus dem Foto heilt sich beim Öffnen', () => { const s = free(), p = make(s, 'watch'); Object.assign(p.spec, { w: 51.5, h: 59.6, d: 5, diag: Math.hypot(50, 58) / 25.4, ratio: 58 / 50 }); expect(errors(s, p).length).toBeGreaterThan(0); run(s, 'updateSpec', [p.id, {}]); expect(errors(s, p)).toEqual([]); expect(p.spec.diag).toBeCloseTo(Math.hypot(50, 58) / 25.4, 2); });
  it('mehr Teile lassen das Gehäuse wachsen', () => { const s = free(), p = make(s, 'phone'), d = p.spec.d; run(s, 'updateSpec', [p.id, { more: { battery: 4 } }]); expect(p.spec.d).toBeGreaterThan(d); expect(errors(s, p)).toEqual([]); });
  it('Kühlung verstärken beendet das Drosseln', () => { const s = free(); for (const c of ['phone', 'tablet', 'watch'] as Cat[]) { const p = make(s, c), old = s.components.length; const r = run(s, 'createComponent', ['chip', 'Heiß', { ...getPart(s, p.spec.parts.chip)!.params, cpu: 16, gpu: 60 }]); expect(r.ok, r.msg).toBe(true); expect(s.components.length).toBe(old + 1); const chip = s.components.find(x => x.name === 'Heiß' && !s.products.some(q => q.spec.parts.chip === x.id))!; run(s, 'updateSpec', [p.id, { parts: { ...p.spec.parts, chip: chip.id } }]); const t = evaluate(s, p.spec).temp; expect(t, c).toBeGreaterThan(47); const x = coolDown(s, p.spec); expect(x, c).toBeTruthy(); run(s, 'updateSpec', [p.id, x!]); expect(evaluate(s, p.spec).temp, c).toBeLessThanOrEqual(47); expect(errors(s, p)).toEqual([]); } });
  it('Wasserfall-Display passt sich jeder Größe an', () => { const s = free(), p = make(s, 'phone'); run(s, 'updateSpec', [p.id, { wrap: 'waterfall' }]); run(s, 'updateSpec', [p.id, { w: 90, h: 180 }]); expect(p.spec.diag).toBeCloseTo(Math.hypot(90, 180) / 25.4, 0); expect(errors(s, p)).toEqual([]); });
});
describe('Eigene Ausstattung je Gerät', () => {
  it('ein Hologramm hat keine Kamera, jede Geräteart eigene Extras', () => { expect([...CATS.holo.req, ...CATS.holo.opt]).not.toContain('camera'); expect(new Set(CAT_KEYS.map(c => Object.keys(GEAR[c]).sort().join())).size).toBeGreaterThan(CAT_KEYS.length - 3); for (const c of CAT_KEYS) expect(Object.keys(GEAR[c]).length, c).toBeGreaterThan(1); });
  it('unbekannte Extras der KI werden verworfen', () => { const s = free(); applyActions(s, [{ do: 'device', new: 'phone', set: { gear: ['pen', 'quatsch'] } }]); expect(s.products.at(-1)!.spec.gear).toEqual(['pen']); });
});

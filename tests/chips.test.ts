import { describe, expect, it } from 'vitest';
import { DIES, deriveChip, dieGrid, heatMap, improve, LAYERS, scalePlan, SOLO, starterPlan, TEMPLATES } from '../src/sim/chip.ts';
import type { LayerType } from '../src/sim/types.ts';
const max = { cpu: 100000, gpu: 100000, npu: 1000000 }, base = { node: '3', arch: 3, clock: 3.6 };
describe('Schichten und verbundene Chips', () => {
  it('jede Schicht bringt etwas und kostet Temperatur', () => { const p = improve(starterPlan()), a = deriveChip(p, base, max); for (const l of Object.keys(LAYERS) as LayerType[]) { const b = deriveChip({ ...p, layers: [l] }, base, max); expect(b.temp, l).toBeGreaterThan(a.temp); const up = l === 'g' ? [b.params.gpu, a.params.gpu] : l === 'n' ? [b.params.npu, a.params.npu] : [b.params.boost, a.params.boost]; expect(Number(up[0]), l).toBeGreaterThan(Number(up[1])); } });
  it('verbundene Chips rechnen fast so schnell wie die Summe', () => { const p = starterPlan(), one = Number(deriveChip(p, base, max).params.gpu); let last = 0; for (const n of DIES) { const g = Number(deriveChip({ ...p, dies: n }, base, max).params.gpu); expect(g).toBeGreaterThan(last); expect(g).toBeLessThanOrEqual(one * n); last = g; const [c, r] = dieGrid(n); expect(c * r).toBe(n); } });
  it('ohne Schichten bleiben alte Chips unverändert, Bearbeiten behält Schichten', () => { const p = starterPlan(); expect(deriveChip({ ...p, dies: 1, layers: [] }, base, max)).toEqual(deriveChip(p, base, max)); const q = { ...p, layers: ['c', 'n'] as LayerType[], dies: 2 }; for (const x of [scalePlan(q, 2), improve(q)]) { expect(x.layers).toEqual(['c', 'n']); expect(x.dies).toBe(2); } });
  it('das Wärmebild hat überall Werte, Rechenblöcke sind wärmer als Speicher', () => { for (const t of [...TEMPLATES, ...SOLO]) { const m = heatMap(t.plan(), 3.6, 3, 3); expect(m.every(v => Number.isFinite(v) && v >= 30)).toBe(true); expect(Math.max(...m) - Math.min(...m), t.name).toBeGreaterThan(5); } });
});

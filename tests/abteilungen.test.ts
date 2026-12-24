import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { evaluate, getPart } from '../src/sim/engineering.ts';
import { CAT_KEYS, CATS } from '../src/sim/catalog.ts';
import { AREAS, areaOf } from '../src/sim/areas.ts';
import { fits } from '../src/sim/gear.ts';
import { HEALTH_SETS, HEALTH_TUNE, healthAcc, healthLoad, SENSE_KEYS } from '../src/sim/health.ts';
import { deriveChip, hits, improve, inside, links, SOLO, starterPlan, TEMPLATES } from '../src/sim/chip.ts';
import type { ChipPlan } from '../src/sim/types.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
const neu = (s: ReturnType<typeof free>, m: string) => { const id = run(s, 'createModel', [m]).id; return s.products.find(p => p.id === id)!; };
const max = { cpu: 100000, gpu: 100000, npu: 1000000 };
describe('Abteilungen', () => {
  it('jede Geräteart gehört zu genau einer Abteilung', () => { for (const c of CAT_KEYS) expect(AREAS.filter(a => a.models.some(m => m.cat === c)).length, c).toBe(1); expect(areaOf('ring').id).toBe('health'); expect(areaOf('monitor').id).toBe('desktops'); });
  it('jedes Modell lässt sich anlegen und ist fehlerfrei', () => { const s = free(); for (const m of AREAS.flatMap(a => a.models)) { const r = run(s, 'createModel', [m.id]); expect(r.ok, m.id).toBe(true); const p = s.products.find(p => p.id === r.id)!, e = evaluate(s, p.spec); expect(p.name).toContain(m.name); expect(e.issues.filter(i => i.level === 'error'), m.id).toEqual([]); expect(e.weight / CATS[m.cat].ref.weight, `${m.id} ${e.weight} g`).toBeGreaterThan(0.4); expect(e.weight / CATS[m.cat].ref.weight, `${m.id} ${e.weight} g`).toBeLessThan(2.6); } expect(run(s, 'createModel', ['quatsch']).ok).toBe(false); });
  it('Studio ist größer, teurer und stärker als Mini', () => { const s = free(), g = (id: string) => { const p = neu(s, id); return { p, e: evaluate(s, p.spec) }; }, a = g('mini'), b = g('studio'); expect(b.p.spec.w).toBeGreaterThan(a.p.spec.w); expect(b.p.price).toBeGreaterThan(a.p.price); expect(b.e.bench.sustained).toBeGreaterThanOrEqual(a.e.bench.sustained); });
});
describe('Gesundheit', () => {
  it('Sensoren gibt es nur bei Uhr und Ring', () => { for (const k of [...SENSE_KEYS, ...HEALTH_TUNE]) expect(CAT_KEYS.filter(c => fits(c, 'sensors', k)), k).toEqual(['watch', 'ring']); });
  it('mehr Messen ist genauer, kostet aber Laufzeit', () => { const s = free(); for (const c of ['watch', 'ring']) { const p = neu(s, c), life = HEALTH_SETS.map(h => { const r = run(s, 'createComponent', ['sensors', h.name, { ...getPart(s, p.spec.parts.sensors)!.params, ...h.set }]); expect(r.ok, r.msg).toBe(true); run(s, 'updateSpec', [p.id, { parts: { ...p.spec.parts, sensors: r.id! } }]); return evaluate(s, p.spec).life; }); expect(life[0]!, c).toBeGreaterThan(life[3]!); expect(life[3]!, c).toBeGreaterThan(3); } expect(healthAcc(HEALTH_SETS[3]!.set)).toBeGreaterThan(healthAcc(HEALTH_SETS[0]!.set)); });
  it('ältere Sensoren ohne die neuen Werte bleiben gültig', () => { const s = free(), r = run(s, 'createComponent', ['sensors', 'Alt', { finger: false, face: false, lidar: false, pulse: true, ecg: true, glucose: false, eye: false }]); expect(r.ok, r.msg).toBe(true); expect(Number.isFinite(healthLoad(s.components[0]!.params))).toBe(true); const p = neu(s, 'ring'); run(s, 'updateSpec', [p.id, { parts: { ...p.spec.parts, sensors: r.id! } }]); expect(evaluate(s, p.spec).overall).toBeGreaterThan(0); });
});
describe('Chip automatisch ergänzen', () => {
  const ok = (p: ChipPlan) => p.blocks.forEach((a, i) => { expect(inside(p, a)).toBe(true); p.blocks.slice(i + 1).forEach(b => expect(hits(a, b)).toBe(false)); });
  it('verbindet alles, ohne den Chip schlechter zu machen', () => { const bare: ChipPlan = { w: 12, h: 12, wires: [], blocks: [{ t: 'p', x: 1, y: 1, w: 4, h: 3 }, { t: 'g', x: 6, y: 1, w: 5, h: 5 }, { t: 'n', x: 1, y: 7, w: 3, h: 3 }] }; for (const p of [bare, starterPlan(), { ...starterPlan(), wires: [] }, ...TEMPLATES.map(t => t.plan()), ...SOLO.map(t => t.plan())]) { const q = improve(p), b = { node: '3', arch: 3, clock: 3 }, r = deriveChip(q, b, max); ok(q); expect(r.linked).toBeCloseTo(1); expect(Number(r.params.boost)).toBeGreaterThanOrEqual(Number(deriveChip(p, b, max).params.boost) - 0.001); expect(q.blocks.slice(0, p.blocks.length).map(b => b.t)).toEqual(p.blocks.map(b => b.t)); expect(links(q).length).toBeGreaterThanOrEqual(links(p).length); } expect(improve({ w: 5, h: 5, blocks: [], wires: [] }).blocks).toEqual([]); });
});

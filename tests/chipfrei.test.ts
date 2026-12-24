import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { evaluate } from '../src/sim/engineering.ts';
import { CATS, CAT_KEYS, FIELDS, KIND_KEYS } from '../src/sim/catalog.ts';
import { autoUnits, deriveChip, hits, inside, links, MAX_DIE, needScale, scalePlan, settle, starterPlan, TEMPLATES } from '../src/sim/chip.ts';
import { fits, useful } from '../src/sim/gear.ts';
import { bay } from '../src/sim/rack.ts';
import type { Cat, ChipPlan } from '../src/sim/types.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
const make = (s: ReturnType<typeof free>, c: Cat) => { const id = run(s, 'createProduct', [c, 'Standard', '', '']).id!; return s.products.find(p => p.id === id)!; };
const big = { cpu: 100000, gpu: 100000, npu: 1000000 };
const valid = (p: ChipPlan) => { for (const [i, a] of p.blocks.entries()) { expect(inside(p, a), `Block ${i} innen`).toBe(true); for (const b of p.blocks.slice(i + 1)) expect(hits(a, b)).toBe(false); } };
describe('Chips ohne enge Grenzen', () => {
  it('Blöcke rücken zur Seite, egal wo gezeichnet wird', () => { let p = starterPlan(), x = 3; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { const k = r() < 0.4 ? -1 : Math.floor(r() * p.blocks.length), b = k < 0 ? { t: 'g', x: r() * p.w, y: r() * p.h, w: r() * 5, h: r() * 5 } : { ...p.blocks[k]!, x: p.blocks[k]!.x + r() * 6 - 3, y: p.blocks[k]!.y + r() * 6 - 3 }; const n = settle(p, b, k); expect(n).toBeTruthy(); p = n!; valid(p); } expect(p.w).toBeLessThanOrEqual(MAX_DIE); });
  it('verschobene Blöcke behalten ihre Leitungen', () => { const p = starterPlan(), n = links(p).length; const q = settle(p, { ...p.blocks[2]!, x: 0.5, y: 0.5 }, 2)!; valid(q); expect(links(q).length).toBe(n); });
  it('die Fläche wächst mit den Kernen', () => { const p = starterPlan(), q = { ...p, blocks: p.blocks.map(b => b.t === 'g' ? { ...b, n: 800 } : b) }, z = scalePlan(q, needScale(q, 1, 3)), g = z.blocks.find(b => b.t === 'g')!; expect(autoUnits(g, 1, 3)).toBeGreaterThan(780); expect(deriveChip(z, { node: '1', arch: 3, clock: 3 }, big).params.gpu).toBe(800); });
  it('der Gigant-Chip lässt sich speichern und in jedes passende Gerät einbauen', () => { const s = Object.assign(free(), { wild: true }), t = TEMPLATES.at(-1)!, q = deriveChip(t.plan(), { node: t.node, arch: 50, clock: 30 }, big); expect(q.params.gpu).toBe(10000); const c = run(s, 'createComponent', ['chip', 'Gigant', q.params, t.plan()]); expect(c.ok, c.msg).toBe(true); for (const cat of CAT_KEYS.filter(c => CATS[c].req.includes('chip'))) { const p = make(s, cat); run(s, 'updateSpec', [p.id, { parts: { ...p.spec.parts, chip: c.id! } }]); const e = evaluate(s, p.spec); expect(e.issues.filter(i => i.level === 'error').map(i => i.text), cat).toEqual([]); expect(Number.isFinite(e.overall) && Number.isFinite(e.temp), cat).toBe(true); expect(Math.max(p.spec.w, p.spec.h, p.spec.d), cat).toBeGreaterThan(82); } });
  it('auch der Server versorgt riesige Chips', () => { const s = free(), c = run(s, 'createComponent', ['chip', 'R', { node: '0.5', arch: 20, cpu: 0, gpu: 20000, npu: 0, clock: 3 }]), p = make(s, 'server'); const bays = [...p.spec.bays!]; bays[1] = bay('gpu', undefined, c.id!); run(s, 'updateSpec', [p.id, { bays }]); expect(evaluate(s, p.spec).throttle).toBeGreaterThan(0.9); });
});
describe('Nur passende Einstellungen', () => {
  it('jedes Pflichtteil hat sinnvolle Einstellungen, der Rest entfällt', () => { for (const c of CAT_KEYS) for (const k of CATS[c].req) expect(useful(c, k), `${c} ${k}`).toBe(true); expect(useful('server', 'sensors')).toBe(false); expect(fits('watch', 'sensors', 'pulse')).toBe(true); expect(fits('laptop', 'sensors', 'pulse')).toBe(false); expect(fits('laptop', 'camera', 'zoom')).toBe(false); });
  it('jede Einstellung kommt bei mindestens einem Gerät vor', () => { for (const k of KIND_KEYS) for (const f of FIELDS[k]) expect(CAT_KEYS.some(c => fits(c, k, f.key) && [...CATS[c].req, ...CATS[c].opt].includes(k)), `${k}.${f.key}`).toBe(true);});
});

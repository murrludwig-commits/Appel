import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { evalProduct } from '../src/sim/engineering.ts';
import { deriveChip, inside, hits, TEMPLATES } from '../src/sim/chip.ts';
import { block, pane } from '../src/three/geo.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
describe('Studio', () => {
  it('Vorlagen passen und liefern die genannten GPU-Kerne', () => { const want = [0, 24, 80, 500]; TEMPLATES.forEach((t, i) => { const p = t.plan(); for (const b of p.blocks) expect(inside(p, b)).toBe(true); p.blocks.forEach((a, x) => p.blocks.forEach((b, y) => { if (x < y) expect(hits(a, b)).toBe(false); })); const r = deriveChip(p, { node: t.node, arch: 3, clock: 3.6 }, { cpu: 512, gpu: 2000, npu: 20000 }); if (want[i]) expect(r.params.gpu).toBe(want[i]); }); });
  it('baut einen Chip mit 500 GPU-Kernen in ein Handy ein', () => {
    const s = free(), pl = TEMPLATES[3]!.plan(), q = deriveChip(pl, { node: '1', arch: 12, clock: 12 }, { cpu: 512, gpu: 2000, npu: 20000 }), c = run(s, 'createComponent', ['chip', 'X', q.params, pl]); expect(c.ok, c.msg).toBe(true); const r = run(s, 'createProduct', ['phone', 'Standard', '', '']), p = s.products.find(x => x.id === r.id)!; run(s, 'updateSpec', [r.id, { parts: { ...p.spec.parts, chip: c.id } }]); expect(run(s, 'startDev', [r.id]).ok).toBe(true); const e = evalProduct(s, p); for (const v of [e.overall, e.temp, e.life, e.weight, e.bench.gpu]) expect(Number.isFinite(v)).toBe(true); expect(p.status).toBe('live');
  });
  it('Ecken und Kanten haben exakte Maße und zeigen nach außen', () => {
    for (const cs of ['round', 'soft', 'chamfer', 'sharp'] as const) for (const es of ['round', 'chamfer', 'flat'] as const) { const g = block(72, 149, 8, [9, 4, 9, 0], cs, 2, es); g.computeBoundingBox(); const z = g.boundingBox!.getSize(new THREE.Vector3()); expect(z.x).toBeCloseTo(72, 3); expect(z.y).toBeCloseTo(149, 3); expect(z.z).toBeCloseTo(8, 3);
      const p = g.attributes.position!, n = g.attributes.normal!, I = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); let vol = 0, bad = 0; for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(p, I.getX(i)); b.fromBufferAttribute(p, I.getX(i + 1)); c.fromBufferAttribute(p, I.getX(i + 2)); vol += a.dot(m.crossVectors(b, c)) / 6; const f = b.clone().sub(a).cross(c.clone().sub(a)); if (f.length() > 1e-3 && f.normalize().dot(m.fromBufferAttribute(n, I.getX(i))) < 0) bad++; } expect(vol, cs + es).toBeGreaterThan(72 * 149 * 8 * 0.9); expect(bad, cs + es).toBe(0); }
    const f = pane(60, 100, [5, 5, 5, 5], 'chamfer'); f.computeBoundingBox(); expect(f.boundingBox!.max.x).toBeCloseTo(30, 3);
  });
});

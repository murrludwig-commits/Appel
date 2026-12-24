import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { safeDrop } from '../src/sim/lab.ts';
import { casedSize, cleanWear, matsFor, WEAR_KEYS, WEAR_KINDS, WEAR_SETS, wearsOf } from '../src/sim/wear.ts';
const make = (cat = 'phone') => { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createProduct', [cat, 'Standard', '', '']).id!; return { s, p: s.products.find(p => p.id === id)! }; };
describe('Zubehör', () => {
  it('neue Geräte haben keins, Hinzufügen und Entfernen lässt den Rest unverändert', () => { const { s, p } = make(), was = JSON.stringify(p.spec); expect(p.spec.wear).toBeUndefined(); expect(run(s, 'setWear', [p.id, 'case', { kind: 'rugged' }]).ok).toBe(true); expect(p.spec.wear?.case?.kind).toBe('rugged'); run(s, 'setWear', [p.id, 'case', null]); expect(JSON.stringify(p.spec)).toBe(was); });
  it('lehnt unpassendes Zubehör ab', () => { const { s, p } = make(); expect(run(s, 'setWear', [p.id, 'band', {}]).ok).toBe(false); expect(wearsOf('watch')).toEqual(['band', 'stand']); expect(wearsOf('server')).toEqual([]); });
  it('speichert nur bekannte Werte und tauscht unmögliche Materialien', () => { expect(cleanWear('case', { kind: 'x', mat: 'gold', color: 'rot', text: 'a'.repeat(50) })).toMatchObject({ kind: 'slim', mat: 'silicone', color: '#2f5f9e', text: 'a'.repeat(18) }); expect(cleanWear('band', { kind: 'link', mat: 'silicone' }).mat).toBe('steel'); });
  it('alle Sets passen zusammen', () => { for (const x of WEAR_SETS) for (const k of WEAR_KEYS) { expect(WEAR_KINDS[k][x.kind[k]!]).toBeTruthy(); expect(matsFor(k, x.kind[k]!)).toContain(x.mat[k]); } });
  it('eine Hülle schützt beim Falltest und wächst mit dem Gerät', () => { const { s, p } = make(), a = safeDrop(s, p.spec); run(s, 'setWear', [p.id, 'case', { kind: 'slim' }]); const b = safeDrop(s, p.spec), w = casedSize(p.spec).w; run(s, 'setWear', [p.id, 'case', { kind: 'rugged' }]); expect(b).toBeGreaterThan(a); expect(safeDrop(s, p.spec)).toBeGreaterThan(b); expect(casedSize(p.spec).w).toBeGreaterThan(w); });
});
describe('Falt-Handys', () => {
  it('jede Bauform lässt sich anlegen und behält ihre Maße', () => { for (const [m, form, w, h] of [['foldwide', 'wide', 161.4, 123.9], ['foldduo', 'duo', 164.6, 117.8], ['flip', 'flip', 75.2, 166.7]] as const) { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createModel', [m]).id!, p = s.products.find(x => x.id === id)!; expect(p.spec.form).toBe(form); expect(p.spec.w).toBeCloseTo(w, 0); expect(p.spec.h).toBeCloseTo(h, 0); expect(run(s, 'updateSpec', [id, { angle: 0 }]).ok).toBe(true); expect(p.spec.w).toBeCloseTo(w, 0); } });
});
describe('Store', () => {
  it('markiert nur Kleinteile, nie die großen Flächen', async () => {
    const T = await import('three'), { markMinor } = await import('../src/three/merge.ts'), g = new T.Group(), m = new T.MeshStandardMaterial(), big = new T.Mesh(new T.BoxGeometry(1, 1, 1), m), small = new T.Mesh(new T.BoxGeometry(0.01, 0.01, 0.01), m); g.add(small, big); markMinor(g);
    expect(big.userData.minor).toBeUndefined(); expect(small.userData.minor).toBe(true); expect(small.visible).toBe(true);
  });
});
describe('Falten in 3D', () => {
  it('zugeklappt liegen alle Teile flach aufeinander, offen in einer Ebene', async () => {
    const T = await import('three'), { buildFold, buildFlip } = await import('../src/three/newdevices.ts'), { buildTri } = await import('../src/three/homedevices.ts');
    for (const [build, layers] of [[buildFold, 2], [buildFlip, 2], [buildTri, 3]] as const) for (const angle of [0, 180]) {
      const G = new T.Group(), m = new T.MeshPhysicalMaterial(), d = 5, sp = { cat: 'fold', w: 150, h: 160, d, corner: 12, angle, notch: 'none', parts: {}, gear: [], colors: [], cam: { x: 0.2, y: 0.1 } };
      const add = (g: import('three').BufferGeometry, q: import('three').Material, x = 0, y = 0, z = 0, _e: unknown = 0, _l = '', to: import('three').Object3D = G) => { const k = new T.Mesh(g, q); k.position.set(x, y, z); to.add(k); return k; };
      build({ s: { parts: [] }, sp, G, add, frame: m, back: m, black: m, det: 4, bev: 1.5, screenMat: () => m, camera() {}, emblem() {}, internals() {} } as never); G.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(G, true).getSize(new T.Vector3()); expect(b.z).toBeLessThan(angle ? d + 2 : layers * d + 3); expect(b.z).toBeGreaterThan(angle ? d - 1 : layers * d - 1);
    }
  });
});

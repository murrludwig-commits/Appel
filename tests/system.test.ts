import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { homeApps } from '../src/three/screen.ts';
const free = () => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createOs', ['T', 'mobile']).id!; return { s, o: s.os.find(o => o.id === id)! }; };
describe('Handysystem gestalten', () => {
  it('Ordner bündeln Apps und lassen sich leeren', () => { const { s, o } = free(), n = homeApps(o.design).length; run(s, 'osDesign', [o.id, { folders: [{ id: 'fold:a', n: 'Arbeit', a: ['mail', 'cal', 'mail'] }, { id: 'fold:b', n: 'Leer', a: [] }] }]); expect(o.design.folders!.length).toBe(1); const l = homeApps(o.design), f = l.find(a => a.id === 'fold:a')!; expect(l.length).toBe(n - 1); expect(f.kids!.map(k => k.id)).toEqual(['mail', 'cal']); expect(l.some(a => a.id === 'mail')).toBe(false); expect(homeApps(o.design, [], true).some(a => a.id === 'mail')).toBe(true); run(s, 'osDesign', [o.id, { folders: [] }]); expect(homeApps(o.design).length).toBe(n); });
  it('gezeichnete Symbole bleiben klein genug zum Speichern', () => { const { s, o } = free(); run(s, 'osDesign', [o.id, { own: { mail: { ink: Array.from({ length: 90 }, () => ({ c: '#fff', w: 0.1, p: Array(2000).fill(0.5) })) } } }]); const k = homeApps(o.design).find(a => a.id === 'mail')!.ink!; expect(k.length).toBe(40); expect(k[0]!.p.length).toBe(600); });
});

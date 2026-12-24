import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { boxSize, packOf, PACKS, BOXES, FINISH, PRINTS } from '../src/sim/pack.ts';
const make = () => { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createProduct', ['phone', 'Standard', '', '']).id!; return { s, p: s.products.find(p => p.id === id)! }; };
describe('Verpackung', () => {
  it('alte Geräte ohne Verpackung bekommen einen Standard, nichts wird dabei verändert', () => { const { p } = make(); expect(p.pack).toBeUndefined(); expect(packOf(p).kind).toBe('lid'); expect(p.pack).toBeUndefined(); });
  it('speichert nur bekannte Werte', () => { const { s, p } = make(); run(s, 'setPack', [p.id, { kind: 'book', color: 'rot', extras: ['cable', 'cable', 'x'], line: 'a'.repeat(99) }]); expect(p.pack).toMatchObject({ kind: 'book', color: '#f4f2ee', extras: ['cable'] }); expect(p.pack!.line).toHaveLength(40); run(s, 'setPack', [p.id, { ink: '#ff0000' }]); expect(p.pack).toMatchObject({ kind: 'book', ink: '#ff0000' }); });
  it('der Karton ist immer größer als das Gerät und bietet Platz fürs Zubehör', () => { for (const [w, d, h] of [[72, 150, 8], [44, 50, 12], [400, 300, 180], [22, 22, 8]] as const) { const a = boxSize(w, d, h, 0), b = boxSize(w, d, h, 3); expect(a.w).toBeGreaterThan(w + 2 * a.t); expect(a.d).toBeGreaterThan(d + 2 * a.t); expect(a.h).toBeGreaterThan(h); expect(b.h).toBeGreaterThan(a.h); expect(b.base).toBeLessThan(b.h); } });
  it('die fertigen Verpackungen sind gültig', () => { for (const x of PACKS) { expect(BOXES[x.p.kind!]).toBeTruthy(); expect(FINISH[x.p.finish!]).toBeTruthy(); expect(PRINTS[x.p.print!]).toBeTruthy(); } });
});

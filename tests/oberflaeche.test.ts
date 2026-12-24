import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { safeSpec } from '../src/app/ai.ts';
import { dressed, GRAIN } from '../src/sim/skins.ts';
import { MATERIALS } from '../src/sim/catalog.ts';
import { evaluate } from '../src/sim/engineering.ts';
const make = () => { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); const id = run(s, 'createProduct', ['phone', 'Standard', '', '']).id!; return { s, p: s.products.find(p => p.id === id)! }; };
describe('Oberflächen', () => {
  it('jedes Material lässt sich verbauen, Marmor ist schwerer als Kork', () => { const { s, p } = make(); expect(dressed(p.spec)).toBe(false); for (const m of Object.keys(MATERIALS)) { expect(run(s, 'updateSpec', [p.id, { back: m, frame: m }]).ok, m).toBe(true); expect(dressed(p.spec), m).toBe(m in GRAIN); } const w = (m: string) => evaluate(s, { ...p.spec, back: m, frame: m }).weight; expect(w('marble')).toBeGreaterThan(w('cork')); });
  it('die KI darf Muster, Verlauf, Farben und Gravur nur in Grenzen setzen', () => { const { s, p } = make(), o = safeSpec(s, p.spec, { skin: { pat: 'honey', size: 999, depth: -4 }, fade: { c: ['#ff0000', 'quatsch'], dir: 'egal' }, tint: { cam: '#112233', btn: 'rot' }, gravur: 'Für Mia', gravurart: 'metal' }); expect(o.skin).toEqual({ pat: 'honey', size: 30, depth: 0.05, on: 'back' }); expect(o.fade!.c).toEqual(['#ff0000', '#ff0000', '#ff0000']); expect(o.fade!.dir).toBe('down'); expect(o.tint!.cam).toBe('#112233'); expect(o.tint!.btn).toBeUndefined(); expect(o.marks![0]).toMatchObject({ t: 'Für Mia', m: 'metal' }); expect(safeSpec(s, p.spec, { skin: { pat: 'nein' } }).skin).toBeUndefined(); });
});

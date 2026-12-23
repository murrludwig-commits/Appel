import { describe, expect, it } from 'vitest';
import { CATS } from '../src/sim/catalog.ts';
import { evaluate, limits } from '../src/sim/engineering.ts';
import { FORMS, formOf, GEAR } from '../src/sim/gear.ts';
import { newGame, migrate } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { safeSpec } from '../src/app/ai.ts';
import type { Cat, GameState, Product } from '../src/sim/types.ts';
const NEU: Cat[] = ['fold', 'glasses', 'console', 'tv', 'drone', 'robot'];
const free = (): GameState => { const s = newGame({ company: 'Test', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
const make = (s: GameState, c: Cat): Product => { const r = run(s, 'createProduct', [c, 'Standard', '', '']); expect(r.ok, r.msg).toBe(true); return s.products.find(p => p.id === r.id)!; };
describe('neue Gerätearten', () => {
  it('lassen sich anlegen, haben ein sinnvolles Gewicht und keine Fehler', () => { const s = free(); for (const c of NEU) { const p = make(s, c), e = evaluate(s, p.spec); expect(e.issues.filter(i => i.level === 'error'), c).toEqual([]); expect(e.weight / CATS[c].ref.weight, `${c} ${e.weight}`).toBeGreaterThan(0.3); expect(e.weight / CATS[c].ref.weight, `${c} ${e.weight}`).toBeLessThan(3); expect(e.temp, c).toBeLessThan(60); expect(e.overall, c).toBeGreaterThan(30); } });
  it('halten die Grenzen beim Verkleinern und Vergrößern ein', () => { const s = free(); for (const c of NEU) { const p = make(s, c), L = limits(s, c); run(s, 'updateSpec', [p.id, { w: L.w[0], h: L.h[0], d: L.d[0] }]); expect(evaluate(s, p.spec).issues.filter(i => i.level === 'error'), c).toEqual([]); } });
  it('Bauform: unbekannte Werte fallen auf die Vorgabe zurück', () => { const s = free(); for (const c of Object.keys(FORMS) as Cat[]) { const p = make(s, c); p.spec.form = 'quatsch'; expect(formOf(p.spec)).toBe(FORMS[c]![0]![0]); p.spec.form = FORMS[c]![1]![0]; expect(formOf(p.spec)).toBe(FORMS[c]![1]![0]); } });
  it('die KI darf Bauform, Winkel und Aufstellung setzen, aber nichts Ungültiges', () => { const s = free(); expect(safeSpec(s, make(s, 'fold').spec, { angle: 400 }).angle).toBe(180); expect(safeSpec(s, make(s, 'drone').spec, { form: 'hexa' }).form).toBe('hexa'); expect(safeSpec(s, make(s, 'drone').spec, { form: 'legs' }).form).toBeUndefined(); expect(safeSpec(s, make(s, 'tv').spec, { stand: 'arm' }).stand).toBeUndefined(); expect(safeSpec(s, make(s, 'robot').spec, { gear: ['arms', 'pen'] }).gear).toEqual(['arms']); });
  it('jedes Extra verbessert etwas', () => { for (const c of NEU) for (const g of Object.values(GEAR[c])) expect(Object.values(g.up).some(v => v! > 0)).toBe(true); });
});
describe('Vorstellen und Verbinden', () => {
  it('ein Film wird begrenzt gespeichert und übersteht Speichern und Laden', () => { const s = free(), p = make(s, 'fold'); run(s, 'setFilm', [p.id, { music: 'calm', mood: 'white', scenes: Array.from({ length: 20 }, () => ({ title: 'x'.repeat(200), text: 'y', shot: 'orbit', sec: 99 })) }]); expect(p.film!.scenes).toHaveLength(12); expect(p.film!.scenes[0]!.title).toHaveLength(60); expect(p.film!.scenes[0]!.sec).toBe(15); const t = migrate(JSON.parse(JSON.stringify(s))); expect(t.products[0]!.film).toEqual(p.film); });
  it('Geräte lassen sich trennen und wieder verbinden', () => { const s = free(), p = make(s, 'tv'); expect(p.link).toBeUndefined(); run(s, 'setLink', [p.id, false]); expect(p.link).toBe(false); run(s, 'setLink', [p.id, true]); expect(p.link).toBeUndefined(); });
});

import { describe, expect, it } from 'vitest';
import { newGame } from '../src/sim/newgame.ts';
import { run } from '../src/sim/actions.ts';
import { evaluate } from '../src/sim/engineering.ts';
import { applyActions } from '../src/app/ai.ts';
import { localIdeas, tryOut } from '../src/app/propose.ts';
const free = () => { const s = newGame({ company: 'T', founder: 'T', color: '#c8371e', difficulty: 'normal', seed: 7 }); run(s, 'setMoney', [0]); return s; };
describe('Drei Entwürfe', () => {
  it('liefert drei verschiedene, baubare Geräte und lässt das Studio unberührt', () => { for (const w of ['Ein Gaming-Handy', 'Ein Laptop', 'Eine Kamera', 'Schwarze Tastatur', 'Smarte Lampe']) { const s = free(), was = JSON.stringify(s), l = localIdeas(s, w); expect(l, w).toHaveLength(3); expect(JSON.stringify(s)).toBe(was); expect(new Set(l.map(x => JSON.stringify(x.spec))).size).toBe(3); for (const x of l) expect(evaluate(x.game, x.spec).issues.filter(i => i.level === 'error'), `${w} ${x.title}`).toEqual([]); } });
  it('die Auswahl baut genau das gezeigte Gerät', () => { const s = free(), x = localIdeas(s, 'Ein rotes Kamera-Handy')[2]!; applyActions(s, [x.action], {}, 'Ein rotes Kamera-Handy'); const p = s.products.at(-1)!.spec; expect({ ...p, parts: 0, layout: 0 }).toEqual({ ...x.spec, parts: 0, layout: 0 }); expect(p.colors[0]).toBe('#b3261e'); });
  it('ein vorhandenes Gerät bekommt drei neue Kleider, der Rest bleibt', () => { const s = free(), id = run(s, 'createProduct', ['phone', 'Standard', '', '']).id!, l = localIdeas(s, 'Überrasch mich', id); expect(l).toHaveLength(3); for (const x of l) { expect(x.spec.parts).toEqual(s.products[0]!.spec.parts); expect(x.game.products).toHaveLength(1); } });
  it('Unsinn wird verworfen', () => { const s = free(); expect(tryOut(s, { new: 'raumschiff' }, '')).toBeNull(); expect(tryOut(s, 'quatsch', '')).toBeNull(); expect(localIdeas(s, 'Was kannst du?')).toEqual([]); });
});

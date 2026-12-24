import type { GameState, ProductSpec } from '../sim/types.ts';
import { CATS } from '../sim/catalog.ts';
import { applyActions, askJson, rules, situation, type Fact } from './ai.ts';
import { localPlan } from './concepts.ts';

/* Drei Entwürfe nebeneinander. Jeder entsteht in einer Kopie des Studios, erst die Auswahl ändert das echte. */
type Obj = Record<string, unknown>;
export interface Idea { title: string; text: string; action: Obj; game: GameState; spec: ProductSpec; name: string; facts: Fact[] }
const obj = (v: unknown): Obj => v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {};
/** Kopie mit allem, was der Entwurf braucht, ohne die schweren Teile der Simulation */
const copy = (s: GameState): GameState => ({ ...s, products: structuredClone(s.products), components: structuredClone(s.components), os: structuredClone(s.os), apps: structuredClone(s.apps), notes: [] });
/** Probiert eine Aktion aus und liefert das fertige Gerät, oder null, wenn sie nicht geht. */
export function tryOut(s: GameState, raw: unknown, wish: string, pid?: string): Pick<Idea, 'action' | 'game' | 'spec' | 'name' | 'facts'> | null {
  const a = { ...obj(raw), do: 'device' } as Obj; if (pid) { a.id = pid; delete a.new; } else if (!(String(a.new) in CATS)) return null; else delete a.id;
  try { const game = copy(s), r = applyActions(game, [a], pid ? { product: pid } : {}, wish), p = pid ? game.products.find(p => p.id === pid) : game.products.length > s.products.length ? game.products.at(-1) : undefined; if (!p || r.steps.length && r.steps.every(x => !x.ok) || (pid && JSON.stringify(p.spec) === JSON.stringify(s.products.find(x => x.id === pid)?.spec))) return null; return { action: a, game, spec: p.spec, name: p.name, facts: r.facts }; } catch { return null; }
}
const STYLES: { title: string; text: string; set: (c: boolean, m: boolean) => Obj }[] = [
  { title: 'Klar', text: 'Ruhige Flächen, weiche Kanten, nichts lenkt ab.', set: (c, m) => ({ ...(c ? {} : { colors: ['#f1f0ec', 'Silber'] }), ...(m ? {} : { frame: 'aluminium', back: 'aluminium' }), estyle: 'round', skin: null, fade: null }) },
  { title: 'Mutig', text: 'Kräftiger Farbverlauf und ein Muster, das man fühlt.', set: c => ({ ...(c ? {} : { colors: ['#d9502a', '#5b2a86'], fade: { c: ['#ff7a3d', '#d6336c', '#5b2a86'], dir: 'diag', on: 'back' } }), skin: { pat: 'waves', size: 7, depth: 0.5, on: 'back' }, estyle: 'chamfer' }) },
  { title: 'Edel', text: 'Dunkles Holz, warmes Metall und feine Kanten.', set: (c, m) => ({ ...(c ? {} : { colors: ['#1c1a18', 'Gold'] }), ...(m ? {} : { back: 'walnut', frame: 'gold' }), estyle: 'flat', skin: null, fade: null }) },
];
/** Drei Entwürfe mit dem Fachwissen des Studios, ohne Claude. */
export function localIdeas(s: GameState, wish: string, pid?: string): Idea[] {
  const plan = pid ? null : localPlan(wish), base = pid ? { do: 'device', id: pid } as Obj : plan?.action; if (!base) return []; const set = obj(base.set), color = 'colors' in set, mat = 'back' in set || 'frame' in set;
  return STYLES.flatMap(x => { const a = { ...base, set: { ...x.set(color, mat), ...set }, ...(pid ? {} : { name: `${String(base.name ?? CATS[base.new as keyof typeof CATS].name)} ${x.title}` }) }, r = tryOut(s, a, wish, pid); return r ? [{ title: x.title, text: x.text, ...r }] : []; });
}
/** Drei deutlich verschiedene Entwürfe von Claude. Ungültige fallen weg. */
export async function aiIdeas(s: GameState, wish: string, page: string, arg: string, pid: string | undefined, signal: AbortSignal): Promise<Idea[]> {
  const r = await askJson<{ entwuerfe?: unknown }>([{ role: 'user', content: `${rules(s)}\n\n${situation(s, page, arg).text}` }, { role: 'user', content: `DREI ENTWÜRFE\nAntworte diesmal nur mit {"entwuerfe":[{"titel": 1 bis 3 Wörter,"text": ein kurzer Satz, was ihn besonders macht,"aktion":{"do":"device",...}}, genau drei Stück]}. ${pid ? `Alle drei ändern das Gerät mit der Kennung ${pid}.` : 'Alle drei legen je ein neues Gerät an, mit "new" und eigenem "name".'} Alle erfüllen den Wunsch, unterscheiden sich aber deutlich in Form, Farbe, Material und Oberfläche (nutze auch skin, fade und tint). Der erste ist ruhig und alltagstauglich, der zweite mutig und ungewöhnlich, der dritte edel.\nWUNSCH\n${wish.slice(0, 2000)}` }], signal);
  return (Array.isArray(r?.entwuerfe) ? r.entwuerfe : []).slice(0, 3).flatMap((x, i) => { const o = obj(x), t = tryOut(s, o.aktion, wish, pid); return t ? [{ title: String(o.titel ?? STYLES[i]!.title).slice(0, 40), text: String(o.text ?? '').slice(0, 160), ...t }] : []; });
}

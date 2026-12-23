/** Kleine Skriptsprache für den App-Baukasten. Eigener Interpreter ohne eval, mit Schrittgrenze gegen Endlosschleifen.
 *
 *   start:                 läuft beim Öffnen
 *   bei Plus:              läuft beim Druck auf den Knopf „Plus“
 *     zähler = zähler + 1
 *     wenn zähler > 9: melde "Zweistellig"
 *     solange n < 10: n = n + 1
 */
export type Val = number | string | boolean;
export interface Program { on: Record<string, { n: number; src: string }[]>; errors: { line: number; text: string }[] }
export class ScriptError extends Error { }
type Tok = { t: 'n' | 's' | 'i' | 'o'; v: string };
const NAME = /[A-Za-zÄÖÜäöüß_][A-Za-zÄÖÜäöüß_0-9]*/y;
function lex(src: string): Tok[] {
  const o: Tok[] = []; let i = 0; while (i < src.length) { const c = src[i]!; if (/\s/.test(c)) { i++; continue; } if (c === '"') { const e = src.indexOf('"', i + 1); if (e < 0) throw new ScriptError('Ein Anführungszeichen fehlt.'); o.push({ t: 's', v: src.slice(i + 1, e) }); i = e + 1; continue; }
    const n = /^\d+(\.\d+)?/.exec(src.slice(i)); if (n) { o.push({ t: 'n', v: n[0] }); i += n[0].length; continue; } NAME.lastIndex = i; const m = NAME.exec(src); if (m) { o.push({ t: 'i', v: m[0] }); i += m[0].length; continue; }
    const two = src.slice(i, i + 2); if (['==', '!=', '<=', '>='].includes(two)) { o.push({ t: 'o', v: two }); i += 2; continue; } if ('+-*/%()<>,'.includes(c)) { o.push({ t: 'o', v: c }); i++; continue; } throw new ScriptError(`Unerwartetes Zeichen „${c}“.`); } return o;
}
const N = (v: Val): number => { const n = typeof v === 'number' ? v : typeof v === 'boolean' ? Number(v) : Number(String(v).trim().replace(',', '.') || 0); if (!Number.isFinite(n)) throw new ScriptError(`„${String(v)}“ ist keine Zahl.`); return n; };
const T = (v: Val): boolean => typeof v === 'string' ? v !== '' : !!v;
export const show = (v: Val | undefined): string => v === undefined ? '' : typeof v === 'number' ? v.toLocaleString('de-DE', { maximumFractionDigits: 4 }) : v === true ? 'ja' : v === false ? 'nein' : v;
const FN: Record<string, (a: Val[]) => Val> = { rund: a => { const k = 10 ** Math.min(6, Math.max(0, N(a[1] ?? 0))); return Math.round(N(a[0]!) * k) / k; }, zufall: a => { const l = Math.ceil(N(a[0]!)), h = Math.floor(N(a[1]!)); return l + Math.floor(Math.random() * (h - l + 1)); }, min: a => Math.min(...a.map(N)), max: a => Math.max(...a.map(N)), wurzel: a => Math.sqrt(N(a[0]!)), betrag: a => Math.abs(N(a[0]!)), länge: a => String(a[0]!).length, text: a => show(a[0]), stunde: () => new Date().getHours(), minute: () => new Date().getMinutes() };
const ARGS: Record<string, [number, number]> = { rund: [1, 2], zufall: [2, 2], min: [1, 9], max: [1, 9], wurzel: [1, 1], betrag: [1, 1], länge: [1, 1], text: [1, 1], stunde: [0, 0], minute: [0, 0] };
/** Rekursiver Abstieg: oder > und > nicht > Vergleich > Strich > Punkt > Vorzeichen > Atom. `env` null = nur prüfen. */
export function evalExpr(src: string, env: Map<string, Val>, check = false): Val {
  const t = lex(src); let i = 0, depth = 0; const is = (v: string) => t[i] && t[i]!.t !== 's' && t[i]!.v === v; const eat = (v: string) => is(v) ? (i++, true) : false;
  const or = (): Val => { let a = and(); while (eat('oder')) { const b = and(); a = T(a) || T(b); } return a; }; const and = (): Val => { let a = not(); while (eat('und')) { const b = not(); a = T(a) && T(b); } return a; }; const not = (): Val => eat('nicht') ? !T(not()) : cmp();
  const cmp = (): Val => { const a = add(); for (const o of ['==', '!=', '<=', '>=', '<', '>']) if (eat(o)) { const b = add(); if (check) return true; const s = typeof a === 'string' && typeof b === 'string'; return o === '==' ? (s ? a === b : N(a) === N(b)) : o === '!=' ? (s ? a !== b : N(a) !== N(b)) : o === '<' ? N(a) < N(b) : o === '>' ? N(a) > N(b) : o === '<=' ? N(a) <= N(b) : N(a) >= N(b); } return a; };
  const add = (): Val => { let a = mul(); for (;;) { if (eat('+')) { const b = mul(); a = check ? 1 : typeof a === 'string' || typeof b === 'string' ? (show(a) + show(b)).slice(0, 2000) : N(a) + N(b); } else if (eat('-')) { const b = mul(); a = check ? 1 : N(a) - N(b); } else return a; } };
  const mul = (): Val => { let a = un(); for (;;) { const o = is('*') ? '*' : is('/') ? '/' : is('%') ? '%' : ''; if (!o) return a; i++; const b = un(); if (check) { a = 1; continue; } if (o !== '*' && N(b) === 0) throw new ScriptError('Division durch null.'); a = o === '*' ? N(a) * N(b) : o === '/' ? N(a) / N(b) : N(a) % N(b); } }; const un = (): Val => { if (!eat('-')) return atom(); const v = atom(); return check ? 1 : -N(v); };
  const atom = (): Val => { if (++depth > 200) throw new ScriptError('Der Ausdruck ist zu verschachtelt.'); const k = t[i++]; if (!k) throw new ScriptError('Der Ausdruck ist unvollständig.'); if (k.t === 'n') return Number(k.v); if (k.t === 's') return k.v; if (k.t === 'o') { if (k.v !== '(') throw new ScriptError(`„${k.v}“ steht an der falschen Stelle.`); const v = or(); if (!eat(')')) throw new ScriptError('Eine Klammer fehlt.'); return v; }
    if (k.v === 'ja') return true; if (k.v === 'nein') return false; if (eat('(')) { const a: Val[] = []; if (!eat(')')) { do a.push(or()); while (eat(',')); if (!eat(')')) throw new ScriptError('Eine Klammer fehlt.'); } if (!Object.hasOwn(FN, k.v)) throw new ScriptError(`Die Funktion „${k.v}“ gibt es nicht.`); const [lo, hi] = ARGS[k.v]!; if (a.length < lo || a.length > hi) throw new ScriptError(`„${k.v}“ erwartet ${lo === hi ? lo : `${lo} bis ${hi}`} Werte.`); return check ? 1 : FN[k.v]!(a); } return env.get(k.v.toLowerCase()) ?? 0; };
  const v = or(); if (i < t.length) throw new ScriptError(`„${t[i]!.v}“ steht an der falschen Stelle.`); return v;
}
const key = (s: string) => s.trim().toLowerCase();
/** Trennt „Bedingung: Anweisung“ am ersten Doppelpunkt außerhalb von Text. */
function split(s: string): [string, string] | null { let q = false; for (let i = 0; i < s.length; i++) { if (s[i] === '"') q = !q; else if (s[i] === ':' && !q) return [s.slice(0, i), s.slice(i + 1).trim()]; } return null; }
const ASSIGN = /^([A-Za-zÄÖÜäöüß_][A-Za-zÄÖÜäöüß_0-9]*)\s*=(?!=)\s*(.+)$/;
function verify(st: string): void { const w = /^(wenn|solange)\s+/i.exec(st); if (w) { const p = split(st.slice(w[0].length)); if (!p || !p[1]) throw new ScriptError(`Nach „${w[1]}“ fehlt „: Anweisung“.`); evalExpr(p[0], new Map(), true); verify(p[1]); return; } if (/^melde\s/i.test(st)) { evalExpr(st.slice(6), new Map(), true); return; } const a = ASSIGN.exec(st); if (!a) throw new ScriptError('Erlaubt sind Zuweisungen, „wenn“, „solange“ und „melde“.'); evalExpr(a[2]!, new Map(), true); }
export function parse(src: string): Program { const p: Program = { on: {}, errors: [] }; let cur: Program['on'][string] | null = null; src.split('\n').forEach((raw, i) => { const l = raw.trim(); if (!l || l.startsWith('#')) return; const h = /^start\s*:$/i.test(l) ? 'start' : /^bei\s+(.+?)\s*:$/i.exec(l)?.[1]; if (h) { cur = p.on[key(h)] ??= []; return; } if (!cur) { p.errors.push({ line: i + 1, text: 'Beginne mit „start:“ oder „bei Knopfname:“.' }); return; } try { verify(l); cur.push({ n: i + 1, src: l }); } catch (e) { p.errors.push({ line: i + 1, text: (e as Error).message }); } }); return p; }
export function runEvent(p: Program, ev: string, env: Map<string, Val>): { msgs: string[]; error?: string } {
  const msgs: string[] = []; let fuel = 5000; const ex = (st: string): void => { if (--fuel < 0) throw new ScriptError('Abgebrochen: Die Schleife läuft zu lange.'); const w = /^(wenn|solange)\s+/i.exec(st); if (w) { const [c, b] = split(st.slice(w[0].length))!; if (w[1]!.toLowerCase() === 'wenn') { if (T(evalExpr(c, env))) ex(b); } else while (T(evalExpr(c, env))) { ex(b); if (--fuel < 0) throw new ScriptError('Abgebrochen: Die Schleife läuft zu lange.'); } return; } if (/^melde\s/i.test(st)) { if (msgs.length < 5) msgs.push(show(evalExpr(st.slice(6), env))); return; } const a = ASSIGN.exec(st)!; if (env.size > 200) throw new ScriptError('Zu viele Variablen.'); env.set(key(a[1]!), evalExpr(a[2]!, env)); };
  for (const l of p.on[key(ev)] ?? []) try { ex(l.src); } catch (e) { return { msgs, error: `Zeile ${l.n}: ${(e as Error).message}` }; } return { msgs };
}
export const fill = (t: string, env: Map<string, Val>): string => t.replace(/\{([^}]+)\}/g, (_, x: string) => { try { return show(evalExpr(x, env)); } catch { return '?'; } });

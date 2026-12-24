import { useEffect, useRef, useState } from 'preact/hooks';
import type { Params } from '../sim/types.ts';
import { evalComponent } from '../sim/engineering.ts';
import { useGame } from '../app/store.ts';
import { Btn, Panel } from './kit.tsx';

interface Entry { id: string; name: string; params: Params; temp?: number }
const JOBS: [string, 'gpu' | 'cpu' | 'npu', string][] = [['gpu', 'gpu', 'Spielszene berechnen'], ['cpu', 'cpu', 'Video fertigstellen'], ['npu', 'npu', 'KI-Bild erzeugen']];
const de = (v: number, d = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: d });
/** Vergleicht Chips in Zahlen und lässt sie gegeneinander antreten. */
export function ChipCompare({ me }: { me: Entry }) {
  const s = useGame(), others = s.components.filter(c => c.kind === 'chip' && c.id !== me.id), [ids, setIds] = useState<string[]>(others.slice(-2).map(c => c.id)), [job, setJob] = useState(0), [t, setT] = useState(-1), raf = useRef(0);
  const list: Entry[] = [me, ...others.filter(c => ids.includes(c.id))], st = list.map(c => evalComponent('chip', c.params)), key = JOBS[job]![1], sc = st.map(x => Math.max(0, x.x[key] ?? 0)), best = Math.max(...sc, 1e-6), secs = sc.map(v => v > 0 ? 2.2 * Math.min(6, Math.pow(best / v, 0.75)) : Infinity), end = Math.max(...secs.filter(Number.isFinite), 0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []); const stop = () => { cancelAnimationFrame(raf.current); setT(-1); }, go = () => { cancelAnimationFrame(raf.current); const t0 = performance.now(), f = () => { const v = (performance.now() - t0) / 1000; setT(Math.min(v, end)); if (v < end) raf.current = requestAnimationFrame(f); }; f(); };
  const rows: [string, (i: number) => number, number, string][] = [['Prozessorkerne', i => Number(list[i]!.params.cpu), 0, ''], ['GPU-Kerne', i => Number(list[i]!.params.gpu), 0, ''], ['KI-Leistung', i => Number(list[i]!.params.npu), 0, ' TOPS'], ['Prozessor', i => st[i]!.x.cpu ?? 0, 0, ' Punkte'], ['Grafik', i => st[i]!.x.gpu ?? 0, 0, ' Punkte'], ['Verbrauch', i => st[i]!.power, 1, ' W'], ['Punkte je Watt', i => st[i]!.score / Math.max(0.01, st[i]!.power), 1, '']];
  return <><Panel title="Wettrennen"><div class="stack">{others.length > 0 ? <div class="pick"><span>Gegen welche Chips?</span><div>{others.map(c => <button key={c.id} type="button" aria-pressed={ids.includes(c.id)} onClick={() => { stop(); setIds(ids.includes(c.id) ? ids.filter(x => x !== c.id) : [...ids, c.id].slice(-3)); }}>{c.name}</button>)}</div></div> : <p class="dim small">Speichere einen zweiten Chip, dann treten sie gegeneinander an.</p>}
    <div class="pick"><span>Aufgabe</span><div role="group" aria-label="Aufgabe">{JOBS.map(([k, , l], i) => <button key={k} type="button" aria-pressed={job === i} onClick={() => { stop(); setJob(i); }}>{l}</button>)}</div></div>
    <div class="race">{list.map((c, i) => { const q = t < 0 ? 0 : Math.min(1, t / secs[i]!), done = q >= 1; return <div key={c.id || 'me'} class={i ? '' : 'me'}><div class="between"><b>{c.name}</b><span class="num">{!Number.isFinite(secs[i]!) ? 'Kann er nicht' : done ? `${de(secs[i]!, 1)} Sekunden` : t < 0 ? '' : `${Math.round(q * 100)} %`}</span></div><div class="lane"><i style={{ width: `${q * 100}%` }} /></div></div>; })}</div><Btn p onClick={go}>{t >= 0 && t < end ? 'Neu starten' : 'Rennen starten'}</Btn></div></Panel>
    <Panel title="Werte"><div class="scroll-x"><table><thead><tr><th></th>{list.map(c => <th key={c.id || 'me'} class="n">{c.name}</th>)}</tr></thead><tbody>{rows.map(([l, f, d, u]) => { const v = list.map((_, i) => f(i)), top = l === 'Verbrauch' ? Math.min(...v) : Math.max(...v); return <tr key={l}><td class="dim">{l}</td>{v.map((x, i) => <td key={i} class="n">{list.length > 1 && x === top ? <b>{de(x, d)}{u}</b> : `${de(x, d)}${u}`}</td>)}</tr>; })}</tbody></table></div>{list.length > 1 && <p class="dim small">Fett markiert ist jeweils der beste Wert.</p>}</Panel></>;
}

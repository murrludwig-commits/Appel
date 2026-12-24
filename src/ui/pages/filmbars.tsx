import type { Scene } from '../../sim/types.ts';
/** Vergleichsbalken einer Filmszene, der längste füllt die Zeile */
export function FilmBars({ l }: { l?: Scene['bars'] }) { if (!l?.length) return null; const top = Math.max(...l.map(b => b.v), 1e-9); return <div class="fbars">{l.map((b, i) => <div key={i} class={i ? '' : 'me'}><span>{b.l}</span><b class="num">{b.t}</b><i><em style={{ width: `${Math.max(3, b.v / top * 100)}%` }} /></i></div>)}</div>; }

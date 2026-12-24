import { useEffect, useRef, useState } from 'preact/hooks';
import type { Film, Product } from '../../sim/types.ts';
import { app } from '../../app/store.ts';
import { endLine } from '../../app/film.ts';
import { FilmBars } from './filmbars.tsx';
import { applause, playMusic, type Playing } from '../../app/music.ts';
import { resolveQuality } from '../../three/quality.ts';
import { SEATS, Stage3D } from '../../three/stage3d.ts';
import { Btn } from '../kit.tsx';

/** Große Vorstellung vor Publikum: spielt die Szenen des Films auf einer 3D-Bühne */
export function Premiere({ p, f, look, onClose }: { p: Product; f: Film; look: { a: string; b: string }; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), all = useRef<HTMLDivElement>(null), st = useRef<Stage3D | null>(null), song = useRef<Playing | null>(null), [i, set] = useState(-1), [auto, setAuto] = useState(true), [view, setView] = useState('auto'), [loud, setLoud] = useState(true), [end, setEnd] = useState(false), [err, setErr] = useState(''), mute = useRef(false), [ready, setReady] = useState(false); mute.current = !loud;
  const music = (on: boolean) => { song.current?.stop(); song.current = on && f.music !== 'none' ? playMusic(f.music) : null; }, cheer = (sec: number, k = 1) => { st.current?.applaud(sec); if (!mute.current) applause(sec, k); };
  useEffect(() => { const old = document.activeElement as HTMLElement | null; let s: Stage3D, off = 0; const go = () => { try { s = st.current = new Stage3D(box.current!, resolveQuality(app.settings.quality), app.game!.company); s.device(app.game!, p.spec, p.spec.colors[0]!); s.warm(f.scenes); s.scene({ title: app.game!.company, text: 'Gleich geht es los.', shot: 'zoom' }, look); void s.ready().then(() => { if (st.current === s) setReady(true); }); } catch { setErr('3D wird von diesem Browser nicht unterstützt.'); } }; /* Erst das Fenster zeigen, dann bauen */ off = window.setTimeout(go, 60); all.current?.querySelector<HTMLElement>('button')?.focus(); return () => { clearTimeout(off); st.current?.dispose(); st.current = null; song.current?.stop(); old?.focus?.(); }; }, []);
  const next = () => { if (i < f.scenes.length - 1) set(i + 1); else if (!end) { setEnd(true); st.current?.scene({ title: endLine(p), text: `${p.name}. ${p.id.startsWith('os:') ? 'Ab jetzt auf deinen Geräten' : `Ab jetzt im Store von ${app.game!.company}`}.`, shot: 'zoom', fx: 'sun' }, look); st.current?.confetti(); cheer(7); } }, start = () => { setEnd(false); st.current?.lights(true); music(loud); cheer(3, 0.8); set(0); };
  useEffect(() => { if (i < 0 || end) return; const sc = f.scenes[i]!; st.current?.scene(sc, look); if (i && ['explode', 'live'].includes(sc.shot)) cheer(2.5, 0.6); }, [i, end]);
  useEffect(() => { if (i < 0 || end || !auto) return; const t = setTimeout(next, (f.scenes[i]!.sec + 1.5) * 1000); return () => clearTimeout(t); }, [i, end, auto]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight' && i >= 0) next(); else if (e.key === 'ArrowLeft' && i > 0) { setEnd(false); set(i - 1); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const see = (v: string) => { setView(v); st.current?.seatAt(v); };
  return <div ref={all} class="stage prem" role="dialog" aria-modal="true" aria-label={`Große Vorstellung: ${p.name}`}><div ref={box} class="premv" />{err && <p class="fin">{err}</p>}
    <div class="premtop"><Btn onClick={onClose}>Beenden</Btn><div class="premseats" role="group" aria-label="Dein Platz"><button type="button" aria-pressed={view === 'auto'} onClick={() => see('auto')}>Regie</button>{Object.entries(SEATS).map(([k, n]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => see(k)}>{n}</button>)}</div></div>
    <p class="vh" aria-live="polite">{i >= 0 && !end ? `${f.scenes[i]!.title}. ${f.scenes[i]!.text}` : ''}</p>
    {i >= 0 && !end && (view === 'crowd' || view === 'auto' && ['back', 'orbit', 'close', 'top'].includes(f.scenes[i]!.shot)) && <div class="premcap" aria-hidden="true"><b>{f.scenes[i]!.title}</b><span>{f.scenes[i]!.text}</span><FilmBars l={f.scenes[i]!.bars} /></div>}<div class="premft">{i < 0 ? <Btn p disabled={!ready} onClick={start}>{ready ? 'Vorstellung beginnen' : 'Bühne wird aufgebaut …'}</Btn> : <>{end ? <Btn p onClick={start}>Noch einmal</Btn> : <><Btn disabled={i < 1} onClick={() => set(i - 1)}>Zurück</Btn><Btn aria-pressed={!auto} onClick={() => setAuto(!auto)}>{auto ? 'Anhalten' : 'Weiterlaufen'}</Btn><Btn p onClick={next}>Weiter</Btn></>}<Btn onClick={() => cheer(4)}>Applaus</Btn><Btn onClick={() => st.current?.confetti()}>Konfetti</Btn></>}<Btn aria-pressed={!loud} onClick={() => { setLoud(!loud); if (i >= 0) music(!loud); }}>{loud ? 'Ton aus' : 'Ton an'}</Btn>{i >= 0 && !end && <span class="num">{i + 1} von {f.scenes.length}</span>}</div></div>;
}

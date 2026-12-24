import { useEffect, useRef, useState } from 'preact/hooks';
import type { Pack, Product } from '../../sim/types.ts';
import { BOXES, EXTRAS, FINISH, packOf, PACKS, PRINTS } from '../../sim/pack.ts';
import { app } from '../../app/store.ts';
import { saveFile } from '../../app/storage.ts';
import { Pack3D } from '../../three/pack3d.ts';
import { resolveQuality } from '../../three/quality.ts';
import { Btn, Panel, Text } from '../kit.tsx';

const Pick = ({ label, on, opts, is }: { label: string; is: (k: string) => boolean; on: (v: string) => void; opts: [string, string][] }) => <div class="pick"><span>{label}</span><div role="group" aria-label={label}>{opts.map(([k, l]) => <button key={k} type="button" aria-pressed={is(k)} onClick={() => on(k)}>{l}</button>)}</div></div>;
const STEPS = ['Geschlossen', 'Offen', 'Gerät', 'Zubehör'];
/** Verpackung gestalten und das eigene Gerät auspacken */
export function PackStudio({ p }: { p: Product }) {
  const k = packOf(p), box = useRef<HTMLDivElement>(null), v = useRef<Pack3D | null>(null), [err, setErr] = useState(''), [at, setAt] = useState(0), [font, setFont] = useState(false), key = JSON.stringify([k, p.spec, p.name, font]), set = (x: Partial<Pack>) => app.quiet('setPack', p.id, x), go = (n: number) => { setAt(n); v.current?.go(n); };
  useEffect(() => { try { v.current = new Pack3D(box.current!, resolveQuality(app.settings.quality)); } catch { setErr('3D wird von diesem Browser nicht unterstützt.'); } void document.fonts?.ready.then(() => setFont(true)); return () => { v.current?.dispose(); v.current = null; }; }, [app.settings.quality]);
  useEffect(() => v.current?.set(app.game!, p, k), [key, app.settings.quality]);
  const color = (l: string, f: 'color' | 'inner' | 'ink') => <label class="f" style={{ flex: 1 }}><span>{l}</span><input type="color" value={k[f]} onInput={e => set({ [f]: e.currentTarget.value })} /></label>;
  const save = async () => { const b = await v.current?.shot(); if (!b) return; try { await saveFile(`${p.name} Verpackung.png`, b); } catch (e) { app.toast((e as Error).message, false); } };
  return <div class="show"><div class="stack fix"><div ref={box} class="labbox" role="img" aria-label={`Verpackung von ${p.name}, ${STEPS[at]}`}>{err && <p class="bad">{err}</p>}</div><div class="row"><Btn p onClick={() => { setAt(3); v.current?.play(); }}>Auspacken</Btn><Btn onClick={() => void save()}>Bild speichern</Btn></div><Pick label="Ansicht" is={x => at === Number(x)} on={x => go(Number(x))} opts={STEPS.map((l, i) => [String(i), l])} /></div>
    <div class="stack" style={{ gap: 14 }}><Panel title="Fertige Verpackungen"><div class="pick"><div>{PACKS.map(x => <button key={x.name} type="button" aria-pressed={Object.entries(x.p).every(([a, b]) => k[a as keyof Pack] === b)} onClick={() => set(x.p)}><i class="dot" style={{ background: x.p.color }} />{x.name}</button>)}</div></div></Panel>
      <Panel title="Karton"><div class="stack"><Pick label="Bauart" is={x => k.kind === x} on={kind => set({ kind })} opts={Object.entries(BOXES)} /><Pick label="Oberfläche" is={x => k.finish === x} on={finish => set({ finish })} opts={Object.entries(FINISH)} /><div class="row">{color('Karton', 'color')}{color('Innen', 'inner')}{color('Aufdruck', 'ink')}</div></div></Panel>
      <Panel title="Aufdruck"><div class="stack"><Pick label="Oben" is={x => k.print === x} on={print => set({ print })} opts={Object.entries(PRINTS)} /><Text label="Text auf der Seite" v={k.line} on={line => set({ line })} max={40} ph={app.game!.company} /></div></Panel>
      <Panel title="Was liegt drin?"><Pick label="Zubehör unter dem Gerät" is={x => k.extras.includes(x)} on={x => { set({ extras: k.extras.includes(x) ? k.extras.filter(y => y !== x) : [...k.extras, x] }); if (at < 3) go(3); }} opts={Object.entries(EXTRAS)} /></Panel></div></div>;
}

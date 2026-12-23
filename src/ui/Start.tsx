import { useMemo, useState } from 'preact/hooks';
import { defaultSpec } from '../sim/engineering.ts';
import { newGame } from '../sim/newgame.ts';
import { app, useApp } from '../app/store.ts';
import { Viewer } from '../three/Viewer.tsx';
import { Btn, Tabs, Text } from './kit.tsx';
import { Account, Importer, Saves } from './pages/system.tsx';
const COL = ['#c8371e', '#1f5f8b', '#2f6f4f', '#8a3f6b', '#b07a1c', '#3b3d45'];
export function Start() {
  useApp(); const [t, setT] = useState<'new' | 'load' | 'acc'>('new'), [c, setC] = useState(''), [col, setCol] = useState(COL[0]!); const demo = useMemo(() => newGame({ company: 'Demo', founder: 'Demo', color: '#c8371e', difficulty: 'easy', seed: 5 }), []); const items = useMemo(() => [{ spec: { ...defaultSpec(demo, 'phone', 'Pro') }, name: 'Smartphone' }], []);
  return <div class="start"><div class="in"><div><h1>Flagship</h1><p style={{ fontSize: 20, maxWidth: '34ch', marginTop: 14 }}>Entwirf eigene Geräte und Chips und stelle sie in deinem 3D-Store aus.</p><div class="hero"><Viewer game={demo} items={items} height="100%" bg="none" mood="warm" /></div></div>
    <div class="box"><Tabs v={t} on={setT} items={[['new', 'Neues Studio'], ['load', 'Laden'], ['acc', 'Konto']]} />{t === 'new' && <form class="stack" onSubmit={e => { e.preventDefault(); app.create({ company: c, founder: c || 'Studio', color: col, difficulty: 'normal' }); }}><Text label="Name deiner Marke" v={c} on={setC} max={24} ph="Aurelis" /><div><p class="small">Markenfarbe</p><div class="row">{COL.map(x => <button key={x} type="button" class="sw" aria-label={x} aria-pressed={x === col} style={{ background: x }} onClick={() => setCol(x)} />)}<input type="color" aria-label="Eigene Farbe" value={col} onInput={e => setCol(e.currentTarget.value)} /></div></div><Btn p type="submit">Studio öffnen</Btn></form>}{t === 'load' && <><Saves /><div><Importer>Spielstand aus Datei laden</Importer></div></>}{t === 'acc' && <Account />}</div></div></div>;
}

import { useMemo, useState } from 'preact/hooks';
import { defaultSpec } from '../sim/engineering.ts';
import { DIFFICULTY, newGame } from '../sim/newgame.ts';
import { app, useApp } from '../app/store.ts';
import { Viewer } from '../three/Viewer.tsx';
import { Btn, Tabs, Text } from './kit.tsx';
import { Account, Importer, Saves } from './pages/system.tsx';
const COL = ['#c8371e', '#1f5f8b', '#2f6f4f', '#8a3f6b', '#b07a1c', '#3b3d45'];
export function Start() {
  useApp(); const [t, setT] = useState<'new' | 'load' | 'acc'>('new'), [c, setC] = useState(''), [f, setF] = useState(''), [col, setCol] = useState(COL[0]!), [d, setD] = useState('normal'); const demo = useMemo(() => newGame({ company: 'Demo', founder: 'Demo', color: '#c8371e', difficulty: 'easy', seed: 5 }), []); const items = useMemo(() => [{ spec: { ...defaultSpec(demo, 'phone', 'Pro') }, name: 'Smartphone' }], []);
  return <div class="start"><div class="in"><div><h1>Flagship</h1><p style={{ fontSize: 20, maxWidth: '34ch', marginTop: 14 }}>Baue einen Technikkonzern auf: vom ersten Chip bis zum eigenen Store.</p><div class="hero"><Viewer game={demo} items={items} height="100%" bg="none" mood="warm" /></div></div>
    <div class="box"><Tabs v={t} on={setT} items={[['new', 'Neues Unternehmen'], ['load', 'Laden'], ['acc', 'Konto']]} />{t === 'new' && <form class="stack" onSubmit={e => { e.preventDefault(); app.create({ company: c, founder: f, color: col, difficulty: d }); }}><Text label="Name des Unternehmens" v={c} on={setC} max={24} ph="Aurelis" /><Text label="Dein Name" v={f} on={setF} max={30} ph="Vor- und Nachname" auto="name" /><div><p class="small">Firmenfarbe</p><div class="row">{COL.map(x => <button key={x} type="button" class="sw" aria-label={x} aria-pressed={x === col} style={{ background: x }} onClick={() => setCol(x)} />)}<input type="color" aria-label="Eigene Farbe" value={col} onInput={e => setCol(e.currentTarget.value)} /></div></div><div role="radiogroup" aria-label="Schwierigkeit" class="stack" style={{ gap: 6 }}>{Object.entries(DIFFICULTY).map(([k, x]) => <button key={k} type="button" role="radio" aria-checked={d === k} class={'card ' + (d === k ? 'sel' : '')} style={{ padding: 10, gap: 0, borderColor: d === k ? undefined : 'var(--line)', borderWidth: d === k ? 2 : 1 }} onClick={() => setD(k)}><b>{x.name}</b><span class="small">{x.text}</span></button>)}</div><Btn p type="submit">Unternehmen gründen</Btn></form>}{t === 'load' && <><Saves /><div><Importer>Spielstand aus Datei laden</Importer></div></>}{t === 'acc' && <Account />}</div></div></div>;
}

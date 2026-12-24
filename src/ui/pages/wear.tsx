import type { Product, WearItem } from '../../sim/types.ts';
import { casedSize, freshWear, matsFor, PLUS, WEAR_KINDS, WEAR_MATS, WEAR_NAMES, WEAR_SETS, wearsOf, type WearKey } from '../../sim/wear.ts';
import { safeDrop } from '../../sim/lab.ts';
import { app, useGame } from '../../app/store.ts';
import { act, Btn, Check, Panel, Text } from '../kit.tsx';

const TONES = ['#1d1d20', '#f1efea', '#8a4f2c', '#c8371e', '#e06a1c', '#e0a63c', '#4f6350', '#2f5f9e', '#a79fc2', '#c9ccd1'];
const mm = (v: number) => v.toFixed(1).replace('.', ',');
/** Hülle, Armband, Ständer und Tasche passend zum Gerät */
export function WearTab({ p, sel, onSel }: { p: Product; sel: WearKey; onSel: (k: WearKey) => void }) {
  const s = useGame(), list = wearsOf(p.spec.cat), k = list.includes(sel) ? sel : list[0]!, it = p.spec.wear?.[k], put = (x: Partial<WearItem>) => app.quiet('setWear', p.id, k, x), c = casedSize(p.spec), have = list.filter(x => p.spec.wear?.[x]);
  const set = (x: typeof WEAR_SETS[number]) => { for (const q of list) app.quiet('setWear', p.id, q, { kind: x.kind[q], mat: x.mat[q], color: x.color[q] }); };
  return <><Panel title="Zubehör"><div class="stack"><p class="dim small">Alles passt automatisch zu Größe, Form, Kamera und Tasten. Änderst du das Gerät, wächst das Zubehör mit.</p>
    <div class="chips" role="group" aria-label="Zubehör">{list.map(x => <button key={x} type="button" aria-pressed={x === k} onClick={() => onSel(x)}>{WEAR_NAMES[x]}{p.spec.wear?.[x] ? ' ✓' : ''}</button>)}</div>
    <div class="pick"><span>Alles im selben Stil</span><div role="group" aria-label="Stil">{WEAR_SETS.map(x => <button key={x.name} type="button" aria-pressed={list.every(q => p.spec.wear?.[q]?.kind === x.kind[q] && p.spec.wear?.[q]?.color === x.color[q])} onClick={() => set(x)}><i class="dot" style={{ background: x.color[k] }} />{x.name}</button>)}</div></div></div></Panel>
    {!it ? <Panel title={WEAR_NAMES[k]}><div class="stack"><p>Noch nicht gestaltet.</p><Btn p onClick={() => put(freshWear(k))}>{WEAR_NAMES[k]} hinzufügen</Btn></div></Panel>
      : <Panel title={WEAR_NAMES[k]} tools={<Btn s onClick={() => act('setWear', p.id, k, null)}>Entfernen</Btn>}><div class="stack"><div class="gear">{Object.entries(WEAR_KINDS[k]).map(([id, x]) => <button key={id} type="button" aria-pressed={it.kind === id} onClick={() => put({ kind: id })}><b>{x.name}</b><span>{x.text}</span></button>)}</div>
        <div class="pick"><span>Material</span><div role="group" aria-label="Material">{matsFor(k, it.kind).map(m => <button key={m} type="button" aria-pressed={it.mat === m} onClick={() => put({ mat: m, ...(m === 'walnut' ? { color: '#6b4329' } : m === 'oak' ? { color: '#c49a66' } : m === 'cork' ? { color: '#b98a58' } : m === 'clear' ? { color: '#ffffff' } : ['aluminium', 'steel', 'titanium'].includes(m) && !['aluminium', 'steel', 'titanium'].includes(it.mat) ? { color: '#c9ccd1' } : {}) })}>{WEAR_MATS[m]}</button>)}</div></div>
        <div class="pick"><span>Farbe</span><div role="group" aria-label="Farbe">{TONES.map(t => <button key={t} type="button" class="sw" aria-label={`Farbe ${t}`} aria-pressed={it.color === t} style={{ background: t }} onClick={() => put({ color: t })} />)}<input type="color" aria-label="Eigene Farbe" value={it.color} onInput={e => put({ color: e.currentTarget.value })} /></div></div>
        {k !== 'band' && !(k === 'case' && it.kind === 'bumper') && !(k === 'stand' && p.spec.cat === 'watch') && <Text label="Prägung" v={it.text ?? ''} on={text => put({ text })} max={18} ph={s.company} />}{PLUS[k] && !(k === 'case' && it.kind === 'bumper') && !(k === 'bag' && it.kind === 'zip') && <Check label={PLUS[k]!} v={!!it.plus} on={plus => put({ plus })} />}
        {k === 'case' && <p class="small">Mit Hülle: {mm(c.w)} × {mm(c.h)} × {mm(c.d)} mm. Dein Gerät übersteht damit Stürze auf Stein bis {mm(safeDrop(s, p.spec))} m, ohne Hülle bis {mm(safeDrop(s, { ...p.spec, wear: undefined }))} m.</p>}</div></Panel>}
    {have.length > 0 && <p class="dim small">Hülle und Armband trägt dein Gerät auch im Store und im Film. In den anderen Bereichen hier siehst du es ohne Hülle.</p>}</>;
}

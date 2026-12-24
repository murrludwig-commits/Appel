import type { Pack, Product } from './types.ts';
/** Verpackung: Bauart, Oberfläche, Aufdruck und Beilagen */
export const BOXES: Record<string, string> = { lid: 'Deckelbox', book: 'Klappbox', slide: 'Schuber' };
export const FINISH: Record<string, string> = { matte: 'Matt', gloss: 'Glänzend', kraft: 'Naturkarton', linen: 'Leinen', metal: 'Metallic' };
export const PRINTS: Record<string, string> = { photo: 'Bild vom Gerät', logo: 'Nur Logo', name: 'Großer Name', art: 'Linien', none: 'Ohne' };
export const EXTRAS: Record<string, string> = { cable: 'Kabel', charger: 'Ladegerät', book: 'Anleitung', cloth: 'Putztuch', sticker: 'Aufkleber' };
export const PACKS: { name: string; p: Partial<Pack> }[] = [
  { name: 'Weiß', p: { kind: 'lid', color: '#f4f2ee', inner: '#ffffff', ink: '#17130f', print: 'photo', finish: 'matte' } }, { name: 'Schwarz', p: { kind: 'lid', color: '#17171a', inner: '#26262a', ink: '#ffffff', print: 'name', finish: 'matte' } },
  { name: 'Natur', p: { kind: 'slide', color: '#b98f62', inner: '#d9bd97', ink: '#2c1d10', print: 'logo', finish: 'kraft' } }, { name: 'Signal', p: { kind: 'book', color: '#c8371e', inner: '#f3e7dc', ink: '#ffffff', print: 'art', finish: 'gloss' } },
  { name: 'Edel', p: { kind: 'book', color: '#1f3a34', inner: '#c9a86a', ink: '#e2c07e', print: 'logo', finish: 'linen' } }, { name: 'Silber', p: { kind: 'slide', color: '#c9ccd1', inner: '#2a2b2f', ink: '#17171a', print: 'photo', finish: 'metal' } },
];
export const packOf = (p: Product): Pack => ({ kind: 'lid', color: '#f4f2ee', inner: '#ffffff', ink: '#17130f', print: 'photo', finish: 'matte', line: '', extras: ['cable', 'book', 'sticker'], ...p.pack });
const hex = (v: unknown, d: string) => /^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : d, one = (v: unknown, l: Record<string, string>, d: string) => typeof v === 'string' && l[v] ? v : d;
/** Nur bekannte Werte speichern. */
export function cleanPack(x: Partial<Pack>, now: Pack): Pack { return { kind: one(x.kind, BOXES, now.kind), color: hex(x.color, now.color), inner: hex(x.inner, now.inner), ink: hex(x.ink, now.ink), print: one(x.print, PRINTS, now.print), finish: one(x.finish, FINISH, now.finish), line: String(x.line ?? now.line).slice(0, 40), extras: (x.extras ?? now.extras).filter((e, i, a) => !!EXTRAS[e] && a.indexOf(e) === i) }; }
/** Maße des Kartons in Millimetern aus der Größe des liegenden Geräts. */
export function boxSize(w: number, d: number, h: number, extras: number) { const m = Math.max(5, Math.min(w, d) * 0.07), t = Math.max(1.2, Math.min(5, Math.max(w, d) * 0.011)), low = extras ? Math.max(10, Math.min(60, Math.min(w, d) * 0.22)) : 0, tray = low + h * 0.55; return { w: w + 2 * (m + t), d: d + 2 * (m + t), t, m, low, tray, base: tray + t * 2, h: low + h + t * 2 + m * 0.4 }; }

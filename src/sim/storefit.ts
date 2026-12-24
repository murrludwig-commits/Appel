import { FURN } from './catalog.ts';
import type { FurnOwn, Furniture } from './types.ts';
/** Eigene Möbel, Tageszeiten und Dekoration im Store */
export const SHAPES: Record<string, string> = { table: 'Tisch', podium: 'Podest', rack: 'Regal', column: 'Säule', steps: 'Stufen' };
export const FMATS: Record<string, string> = { oak: 'Eiche', walnut: 'Nussbaum', white: 'Weiß', dark: 'Schwarz', metal: 'Metall', glass: 'Glas', stone: 'Beton', color: 'Eigene Farbe' };
/** Möbel, deren Hauptmaterial sich ändern lässt */
export const STYLED = ['custom', 'table', 'hero', 'shelf', 'vitrine', 'counter', 'window', 'demo'];
export const OWN0: Required<FurnOwn> = { shape: 'table', w: 1.8, d: 0.9, h: 0.9, n: 2, mat: 'oak', color: '#c8371e', glow: true };
export const TIMES: Record<string, string> = { auto: 'Passend zum Licht', dawn: 'Morgen', noon: 'Mittag', dusk: 'Abend', night: 'Nacht', real: 'Wie bei dir draußen' };
export const DECOS: Record<string, string> = { none: 'Ohne', xmas: 'Weihnachten', summer: 'Sommer', neon: 'Neon' };
export const timeNow = (t: string | undefined, hour: number): string => t !== 'real' ? t ?? 'auto' : hour >= 5 && hour < 10 ? 'dawn' : hour >= 10 && hour < 17 ? 'noon' : hour >= 17 && hour < 20 ? 'dusk' : 'night';
/** Grundfläche ohne Drehung */
export const sizeOf = (f: Furniture): { w: number; d: number } => { const d = FURN[f.type]!; return f.type === 'custom' ? { w: f.own?.w ?? OWN0.w, d: f.own?.d ?? OWN0.d } : { w: d.w, d: d.d }; };
export const slotsOf = (f: Furniture): number => f.type === 'custom' ? f.own?.n ?? OWN0.n : FURN[f.type]!.slots;
const lim = (v: unknown, a: number, b: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.max(a, Math.min(b, n)) * 100) / 100 : d; };
export function cleanOwn(x: FurnOwn, type: string): FurnOwn { const o = { ...OWN0, ...x }, skin = { ...(x.mat !== undefined ? { mat: FMATS[x.mat] ? x.mat : 'oak' } : {}), color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : OWN0.color }; if (type !== 'custom') return skin; return { ...skin, mat: skin.mat ?? 'oak', shape: SHAPES[o.shape] ? o.shape : 'table', w: lim(o.w, 0.4, 5, OWN0.w), d: lim(o.d, 0.3, 3, OWN0.d), h: lim(o.h, 0.2, 2.4, OWN0.h), n: Math.round(lim(o.n, 0, 8, OWN0.n)), glow: o.glow !== false }; }

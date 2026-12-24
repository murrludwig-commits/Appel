import { formSet } from './gear.ts';
import type { Cat, ProductSpec } from './types.ts';
import { CATS } from './catalog.ts';
import { BAY_COUNTS } from './rack.ts';

/** Übliche Größen je Geräteart. Mit Display zählt die Bilddiagonale, bei Uhren die Gehäusehöhe, beim Ring der Innenumfang. */
export const INCHES: Partial<Record<Cat, number[]>> = { reader: [6, 7, 7.8, 10.3, 13.3], phone: [5.4, 5.8, 6.1, 6.3, 6.7, 6.9], tablet: [8.3, 10.9, 11, 13], laptop: [13, 14, 15, 16, 17.3], desktop: [24, 27, 32], monitor: [24, 27, 32, 40, 49], fold: [6.7, 7.6, 8, 10], console: [6, 7, 8, 10], tv: [43, 55, 65, 77, 85, 100] };
export const WATCH_MM = [40, 42, 44, 46, 49];
export const RING_SIZES = [48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68];
/** Name und Faktoren auf Breite, Höhe und Tiefe des Grundmodells */
type Step = [string, number, number, number];
const all = (...l: [string, number][]): Step[] => l.map(([n, k]) => [n, k, k, k]);
export const STEPS: Partial<Record<Cat, Step[]>> = {
  headphones: all(['Klein', 0.93], ['Mittel', 1], ['Groß', 1.08]), headset: all(['Klein', 0.94], ['Mittel', 1], ['Groß', 1.08]), speaker: all(['Mini', 0.65], ['Klein', 0.8], ['Mittel', 1], ['Groß', 1.35], ['Sehr groß', 1.75]),
  accessory: [['Klein', 0.85, 0.8, 1], ['Mittel', 1, 1, 1], ['Groß', 1.12, 1.35, 1.4]], mini: all(['Klein', 0.85], ['Mittel', 1], ['Groß', 1.25]), studio: all(['Klein', 0.88], ['Mittel', 1], ['Groß', 1.25]), holo: [['Klein', 0.6, 0.85, 0.6], ['Mittel', 1, 1, 1], ['Groß', 1.45, 1.2, 1.45], ['Sehr groß', 2, 1.4, 2]],
  tracker: [['Klein', 0.75, 0.9, 1], ['Mittel', 1, 1, 1], ['Groß', 1.6, 1.2, 1.2]], glasses: [['Schmal', 0.95, 0.95, 0.97], ['Mittel', 1, 1, 1], ['Breit', 1.06, 1.05, 1.03]], drone: all(['Mini', 0.55], ['Klein', 0.75], ['Mittel', 1], ['Groß', 1.5], ['Sehr groß', 2.3]), robot: all(['Klein', 0.6], ['Mittel', 1], ['Groß', 1.6], ['Menschengroß', 2.18]),
  cam: all(['Klein', 0.86], ['Mittel', 1], ['Groß', 1.18]), pad: all(['Klein', 0.88], ['Mittel', 1], ['Groß', 1.08]), home: all(['Klein', 0.8], ['Mittel', 1], ['Groß', 1.3]), keys: all(['Schmal', 0.92], ['Mittel', 1], ['Breit', 1.08]), mouse: all(['Klein', 0.88], ['Mittel', 1], ['Groß', 1.1]), pen: [['Kurz', 1, 0.78, 1], ['Mittel', 1, 1, 1], ['Dick', 1.35, 1, 1.35]],
};
/** Maße einer Größe. Geräte mit mehreren Bauformen gehen von der gewählten Form aus. */
export const stepSize = (c: Cat, [, a, b, d]: Step, form = '') => { const D = { ...CATS[c].def, ...formSet(c, form) }, r = (v: number) => Math.round(v * 10) / 10; return { w: r(D.w * a), h: r(D.h * b), d: r(D.d * d) }; };
export const BAY_SIZES = BAY_COUNTS.filter(n => n >= 4 && n <= 32);

/* ---------- Ring ---------- */
export const fingerOf = (sp: Pick<ProductSpec, 'w' | 'd' | 'finger'>): number => sp.finger ?? sp.w - 2 * sp.d;
export const ringSize = (inner: number): number => Math.round(inner * Math.PI);
export const ringInner = (size: number): number => +(size / Math.PI).toFixed(2);
/** Kleinster und größter Innendurchmesser: Größe 44 bis 72 */
export const FINGER: [number, number] = [ringInner(44), ringInner(72)];

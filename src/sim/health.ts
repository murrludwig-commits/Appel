import type { Cat, Params } from './types.ts';

/** Gesundheitssensoren gibt es nur bei Geräten, die auf der Haut liegen. */
export const isHealth = (c: Cat): boolean => c === 'watch' || c === 'ring';
/** need: so viel Strom braucht der Sensor im Vergleich, score: Beitrag zur Bewertung, cost: Bauteilpreis */
export interface Sense { name: string; text: string; need: number; score: number; cost: number; sample: string }
export const SENSES: Record<string, Sense> = {
  pulse: { name: 'Puls und Sauerstoff', text: 'Grünes und rotes Licht misst Herzschlag und Sauerstoff im Blut.', need: 0.05, score: 6, cost: 1.5, sample: '64 Schläge, 98 %' },
  ecg: { name: 'EKG', text: 'Zwei Kontakte zeichnen den Herzrhythmus auf.', need: 0.02, score: 8, cost: 3, sample: 'Sinusrhythmus' },
  temp: { name: 'Hauttemperatur', text: 'Erkennt Abweichungen von deinem normalen Wert.', need: 0.01, score: 4, cost: 1.2, sample: '34,6 °C' },
  bp: { name: 'Blutdruck', text: 'Schätzt den Druck aus der Pulswelle.', need: 0.06, score: 12, cost: 7, sample: '118 zu 76' },
  glucose: { name: 'Blutzucker', text: 'Misst mit Licht, ganz ohne Nadel.', need: 0.09, score: 22, cost: 14, sample: '95 mg/dl' },
  sleep: { name: 'Schlaf und Atmung', text: 'Erkennt Schlafphasen und Atempausen.', need: 0.03, score: 5, cost: 1, sample: '7 Std. 40 Min.' },
  stress: { name: 'Stress', text: 'Misst den Hautwiderstand und sagt, wann eine Pause guttut.', need: 0.02, score: 4, cost: 1.4, sample: 'Niedrig' },
  hydra: { name: 'Flüssigkeit', text: 'Erinnert dich ans Trinken, bevor du Durst hast.', need: 0.03, score: 6, cost: 4, sample: '82 %' },
  motion: { name: 'Bewegung und Sturz', text: 'Zählt Schritte, erkennt Sport und ruft nach einem Sturz Hilfe.', need: 0.02, score: 4, cost: 0.8, sample: '7.420 Schritte' },
};
export const SENSE_KEYS = Object.keys(SENSES);
/** Feineinstellungen: Messlichter, Messungen je Stunde, Genauigkeit */
export const HEALTH_TUNE = ['leds', 'rate', 'acc'];
const n = (v: unknown, d: number) => { const x = Number(v); return Number.isFinite(x) && v !== undefined ? x : d; };
/** Mehrverbrauch durch Messen als Anteil am Gesamtverbrauch. */
export function healthLoad(p: Params): number { const on = SENSE_KEYS.reduce((a, k) => a + (p[k] ? SENSES[k]!.need : 0), 0); return on * Math.pow(n(p.rate, 12) / 12, 0.6) * Math.sqrt(n(p.leds, 4) / 4) * (0.7 + n(p.acc, 2) * 0.15); }
/** Messgenauigkeit in Prozent. Mehr Licht und häufigere Messungen helfen, mit abnehmendem Nutzen. */
export function healthAcc(p: Params): number { return Math.min(99, Math.round(76 + n(p.acc, 2) * 3 + Math.log2(n(p.leds, 4)) * 1.6 + Math.log2(n(p.rate, 12) / 12 + 1) * 0.9)); }
const only = (...l: string[]): Params => Object.fromEntries(SENSE_KEYS.map(k => [k, l.includes(k)]));
export const HEALTH_SETS: { name: string; set: Params }[] = [
  { name: 'Alltag', set: { ...only('pulse', 'sleep', 'motion'), leds: 4, rate: 12, acc: 2 } },
  { name: 'Sport', set: { ...only('pulse', 'ecg', 'temp', 'hydra', 'motion'), leds: 10, rate: 600, acc: 4 } },
  { name: 'Schlaf', set: { ...only('pulse', 'temp', 'sleep', 'stress'), leds: 4, rate: 60, acc: 3 } },
  { name: 'Alles', set: { ...only(...SENSE_KEYS), leds: 16, rate: 120, acc: 5 } },
];

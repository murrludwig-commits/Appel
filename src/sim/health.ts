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
/** Eine Beispielnacht: Phase (0 wach, 1 Traum, 2 leicht, 3 tief) und Minuten. */
export const NIGHT: [number, number][] = [[0, 8], [2, 22], [3, 48], [2, 30], [1, 18], [2, 40], [3, 36], [2, 34], [1, 32], [0, 5], [2, 46], [3, 18], [2, 42], [1, 44], [2, 40], [0, 7], [2, 10]];
export function nightSum() { const by = [0, 0, 0, 0]; for (const [k, m] of NIGHT) by[k]! += m; const bed = by.reduce((a, b) => a + b, 0), total = bed - by[0]!; return { by, bed, total, score: Math.min(100, Math.round(total / 480 * 60 + Math.min(1, by[3]! / 90) * 20 + Math.min(1, by[1]! / 100) * 20)) }; }
/** speed in km/h, top: Puls nach dem Aufwärmen, burn: kcal pro Minute */
export interface Sport { name: string; goal: string; top: number; burn: number; speed: number; unit: string; paceName: string }
export const SPORTS: Record<string, Sport> = {
  run: { name: 'Laufen', goal: '5 Kilometer', top: 156, burn: 11, speed: 10.4, unit: 'Kilometer', paceName: 'Min. pro km' }, bike: { name: 'Radfahren', goal: '20 Kilometer', top: 138, burn: 9, speed: 24, unit: 'Kilometer', paceName: 'km/h' },
  swim: { name: 'Schwimmen', goal: '1.000 Meter', top: 142, burn: 10, speed: 2.6, unit: 'Meter', paceName: 'Min. pro 100 m' }, walk: { name: 'Gehen', goal: '30 Minuten', top: 102, burn: 4.5, speed: 5.4, unit: 'Kilometer', paceName: 'Min. pro km' },
  power: { name: 'Krafttraining', goal: '6 Übungen', top: 128, burn: 7, speed: 0, unit: 'Wiederholungen', paceName: 'Satz' }, yoga: { name: 'Yoga', goal: '20 Minuten', top: 88, burn: 3, speed: 0, unit: 'Atemzüge', paceName: 'Übung' },
};
/** Beispielwerte nach so vielen Sekunden Training. */
export function sportNow(s: Sport, sec: number) {
  const m = sec / 60, pulse = Math.round(68 + (s.top - 68) * (1 - Math.exp(-m / 2.5)) + Math.sin(sec / 23) * 4), km = s.speed * m / 60, pc = s.unit === 'Meter' ? 6 / s.speed : s.speed ? 60 / s.speed : 0, clock = (x: number) => `${Math.floor(x)}:${String(Math.floor(x % 1 * 60)).padStart(2, '0')}`;
  return { pulse, zone: pulse < 104 ? 1 : pulse < 122 ? 2 : pulse < 141 ? 3 : pulse < 160 ? 4 : 5, kcal: Math.round(s.burn * m), dist: s.unit === 'Meter' ? String(Math.round(km * 1000)) : s.speed ? km.toFixed(2).replace('.', ',') : String(Math.floor(m * (s.name === 'Yoga' ? 6 : 14))), pace: !s.speed ? String(1 + Math.floor(m / 3)) : s.paceName === 'km/h' ? s.speed.toFixed(1).replace('.', ',') : clock(pc) };
}

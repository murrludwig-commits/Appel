import type { GameState } from './types.ts';
/** Deterministischer Zufall: Der Zustand liegt im Spielstand, dadurch sind Läufe reproduzierbar. */
export function rnd(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (s: { rng: number }, a: number, b: number) => a + rnd(s) * (b - a);
export const int = (s: { rng: number }, a: number, b: number) => Math.floor(range(s, a, b + 1));
export const pick = <T>(s: { rng: number }, a: readonly T[]): T => a[Math.floor(rnd(s) * a.length)]!;
export const chance = (s: { rng: number }, p: number) => rnd(s) < p;
export function gauss(s: { rng: number }): number { return (rnd(s) + rnd(s) + rnd(s) + rnd(s) - 2) * 1.73; }
/** Rundet zufällig auf/ab, damit kleine Nachfragemengen im Mittel stimmen. */
export function stochRound(s: { rng: number }, x: number): number { const f = Math.floor(x); return f + (rnd(s) < x - f ? 1 : 0); }
export function weighted<T>(s: { rng: number }, items: readonly T[], w: (t: T) => number): T {
  let sum = 0; for (const i of items) sum += w(i);
  let r = rnd(s) * sum; for (const i of items) { r -= w(i); if (r <= 0) return i; } return items[items.length - 1]!;
}
export const uid = (s: GameState, p: string) => p + (s.nextId++).toString(36);
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

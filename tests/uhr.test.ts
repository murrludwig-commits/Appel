import { describe, expect, it } from 'vitest';
import { NIGHT, nightSum, SPORTS, sportNow } from '../src/sim/health.ts';
import { COMPS, COMP_VAL, FACES, timeWords } from '../src/three/faces.ts';
import { safeDesign } from '../src/app/ai.ts';
import type { OsDesign } from '../src/sim/types.ts';
describe('Uhr und Gesundheit', () => {
  it('Schlafphasen ergeben zusammen die Nacht', () => { const n = nightSum(); expect(n.bed).toBe(NIGHT.reduce((a, x) => a + x[1], 0)); expect(n.bed).toBe(480); expect(n.total + n.by[0]!).toBe(n.bed); expect(n.score).toBeGreaterThan(50); expect(n.score).toBeLessThanOrEqual(100); });
  it('Training steigt an und bleibt im Rahmen', () => { for (const s of Object.values(SPORTS)) { const a = sportNow(s, 5), b = sportNow(s, 1200); expect(b.pulse).toBeGreaterThan(a.pulse); expect(b.pulse).toBeLessThan(175); expect(b.kcal).toBeGreaterThan(a.kcal); expect(Number(b.dist.replace(',', '.'))).toBeGreaterThan(0); } });
  it('sagt die Uhrzeit in Worten', () => { expect(timeWords(10, 24).join(' ')).toBe('fünf vor halb elf'); expect(timeWords(13, 0).join(' ')).toBe('ein Uhr'); expect(timeWords(12, 58).join(' ')).toBe('ein Uhr'); expect(timeWords(23, 45).join(' ')).toBe('viertel vor zwölf'); });
  it('die KI darf nur bekannte Zifferblätter setzen', () => { const now = {} as OsDesign; expect(safeDesign({ face: { kind: 'diver', comps: ['pulse', 'x'], hand: '#ff0000' } }, now).face).toMatchObject({ kind: 'diver', comps: ['pulse'], hand: '#ff0000' }); expect(safeDesign({ face: { kind: 'böse' } }, now).face!.kind).toBe('rings'); expect('face' in safeDesign({}, now)).toBe(false); expect(Object.keys(FACES)).toHaveLength(8); for (const k of Object.keys(COMPS)) expect(COMP_VAL[k]).toBeTruthy(); });
});

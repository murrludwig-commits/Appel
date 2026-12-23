import { describe, expect, it } from 'vitest';
import { evalExpr, fill, parse, runEvent, type Val } from '../src/app/script.ts';
const ev = (x: string, v: Record<string, Val> = {}) => evalExpr(x, new Map(Object.entries(v)));
describe('App-Skript', () => {
  it('rechnet mit Vorrang, Klammern und Vorzeichen', () => { expect(ev('2 + 3 * 4')).toBe(14); expect(ev('-(2 + 3) * 2')).toBe(-10); expect(ev('10 - 3 - 2')).toBe(5); expect(ev('7 % 4')).toBe(3); });
  it('vergleicht und verknüpft', () => { expect(ev('a > 3 und nicht b', { a: 5, b: false })).toBe(true); expect(ev('"a" + 1')).toBe('a1'); });
  it('meldet Fehler statt sie zu verschlucken', () => { expect(() => ev('1 / 0')).toThrow('null'); expect(() => ev('2 +')).toThrow(); expect(() => ev('constructor(1)')).toThrow('gibt es nicht'); expect(parse('x = 1').errors).toHaveLength(1); expect(parse('start:\n  alert(1)').errors).toHaveLength(1); });
  it('führt Ereignisse aus', () => { const p = parse('start:\n n = 0\nbei Plus:\n n = n + 1\n wenn n == 2: melde "Zwei: " + n'), e = new Map<string, Val>(); expect(p.errors).toEqual([]); runEvent(p, 'start', e); runEvent(p, 'Plus', e); expect(runEvent(p, 'plus', e).msgs).toEqual(['Zwei: 2']); expect(fill('Stand {n * 2}', e)).toBe('Stand 4'); });
  it('bricht Endlosschleifen ab', () => { const p = parse('start:\n solange 1 == 1: x = x + 1'); expect(runEvent(p, 'start', new Map()).error).toContain('zu lange'); });
});

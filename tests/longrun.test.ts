import { describe, expect, it } from 'vitest';
import { bot } from '../scripts/longrun.ts';
import { valuation } from '../src/sim/core.ts';
import { advance } from '../src/sim/engine.ts';
import { evalProduct } from '../src/sim/engineering.ts';
import { newGame } from '../src/sim/newgame.ts';
describe('Dauerlauf', () => { it('bleibt über vier Jahre stabil', () => { const s = newGame({ company: 'Test', founder: 'T', color: '#123456', difficulty: 'normal', seed: 7 }); for (let d = 0; d < 365 * 4; d++) { bot(s); advance(s, 24); } expect(Number.isFinite(s.cash)).toBe(true); expect(Number.isFinite(valuation(s))).toBe(true); expect(s.bankrupt).toBe(false); expect(JSON.stringify(s)).not.toContain('null,null,null,null,null,null,null'); for (const p of s.products) { expect(Number.isFinite(evalProduct(s, p).overall)).toBe(true); expect(s.stock[p.id] ?? 0).toBeGreaterThanOrEqual(0); } expect(JSON.stringify(s).length).toBeLessThan(4e6); }, 90000); });

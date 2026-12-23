/** Balance- und Stabilitätstest: Ein einfacher Bot spielt mehrere Jahre. Aufruf: node scripts/longrun.ts [Jahre] [Startwert] */
import { newGame } from '../src/sim/newgame.ts';
import { advance } from '../src/sim/engine.ts';
import { A, run } from '../src/sim/actions.ts';
import { insights } from '../src/sim/assistant.ts';
import { dayOf, money, sold30 } from '../src/sim/core.ts';
import { evalProduct, frontier } from '../src/sim/engineering.ts';
import { TECHS, CATS, type CatDef } from '../src/sim/catalog.ts';
import type { Cat, GameState } from '../src/sim/types.ts';

export function bot(s: GameState): void {
  const day = dayOf(s); if (day === 1) { const r = A.createProduct(s, 'phone'); console.log(A.startDev(s, r.id!).msg); for (const k in s.auto) s.auto[k] = 'auto'; A.recruit(s, 'hw', 2); }
  for (const p of s.products) { if (p.status === 'ready' && (s.stock[p.id] ?? 0) > 250) A.releaseNow(s, p.id); }
  if (day % 30 === 15) { for (const c of Object.keys(CATS) as Cat[]) { const C: CatDef = CATS[c]; if (C.tech && !s.tech.includes(C.tech)) continue; const all = s.products.filter(p => p.spec.cat === c && p.status !== 'retired'); const nw = all.sort((a, b) => b.createdDay - a.createdDay)[0]; if (s.cash < 4e6 || s.products.some(p => p.status === 'dev')) continue; if (!nw || day - nw.createdDay > 330) { const r = nw ? A.deriveProduct(s, nw.id) : A.createProduct(s, c, day > 700 && s.rep > 55 ? 'Pro' : 'Standard'); const p = s.products.find(p => p.id === r.id)!; const e = evalProduct(s, p); p.price = Math.round(Math.max(e.unit * 1.9 * 1.19 / 10, 1)) * 10 - 1; const d = A.startDev(s, p.id); if (!d.ok) console.log(c, d.msg); } } for (const p of s.products) if (p.status === 'live' && day - p.releaseDay > 760) A.retire(s, p.id); A.autoStock(s); }
  if (day % 60 === 20 && s.cash > 12e6) { const d = (['rnd', 'hw', 'sw', 'sales', 'mkt', 'log', 'service', 'exec'] as const)[(day / 60 | 0) % 8]!; A.recruit(s, d, Math.min(8, 1 + Math.floor(s.cash / 4e7))); }
  if (!s.research.active && !s.research.queue.length) { const t = TECHS.filter(t => !s.tech.includes(t.id) && t.req.every(r => s.tech.includes(r))).sort((a, b) => a.cost - b.cost)[0]; if (t) run(s, 'startResearch', [t.id]); }
}
if (process.argv[1]?.endsWith('longrun.ts')) {
  const years = +(process.argv[2] ?? 6), s = newGame({ company: 'Testwerk', founder: 'Bot', color: '#c8371e', difficulty: process.argv[4] ?? 'normal', seed: +(process.argv[3] ?? 7) }); const t0 = performance.now(); let max = 0;
  for (let d = 0; d < years * 365 && !s.bankrupt; d++) { const t = performance.now(); advance(s, 24); max = Math.max(max, performance.now() - t); bot(s); if (d % 91 === 90) { const l = s.products.filter(p => p.status === 'live'); console.log(`J${(d / 365).toFixed(1)} Kasse ${money(s.cash)} Umsatz/M ${money(s.months.at(-1)?.revenue ?? 0)} Gewinn/M ${money(s.months.at(-1)?.profit ?? 0)} Ruf ${s.rep.toFixed(0)} Bek ${(s.markets.de!.aware * 100).toFixed(1)}% Märkte ${Object.values(s.markets).filter(m => m.open).length} Team ${s.staff.length} Tech ${s.tech.length} | ${l.map(p => `${p.name.slice(-16)}:${sold30(p)}/${s.stock[p.id] | 0} ★${p.rating.toFixed(1)} Q${(evalProduct(s, p).overall / 78 / frontier(d) * 100).toFixed(0)}`).slice(-4).join(' ')} | Store ${s.store.hist.slice(-30).reduce((a, h) => a + h.v, 0)}/${s.store.hist.slice(-30).reduce((a, h) => a + h.b, 0)} | Phone ${((s.shares.phone?.me ?? 0) * 100).toFixed(2)}%`); } }
  console.log(`\n${(performance.now() - t0).toFixed(0)} ms gesamt, längster Tag ${max.toFixed(1)} ms, Spielstand ${(JSON.stringify(s).length / 1024).toFixed(0)} KB, insolvent: ${s.bankrupt}`); console.log(s.comps.map(c => `${c.name}: ${c.alive ? money(c.cash) : 'insolvent'} U ${money(c.revenue30)} G ${money(c.profit30)}`).join('\n')); console.log(insights(s).slice(0, 5).map(i => i.title).join(' | '));
}

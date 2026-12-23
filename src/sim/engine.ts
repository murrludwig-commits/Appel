import type { GameState } from './types.ts';
import { dateOf, dayOf, isFree } from './core.ts';
import { closeMonth, devDaily, financeDaily, logisticsDaily, productionDaily, quarterTax, researchDaily, serviceDaily, softwareDaily, staffDaily } from './company.ts';
import { competitorsMonthly, economyDaily, marketDaily, marketingDaily, reviewsDaily, storeClose, storeHour } from './market.ts';
import { managersDaily } from './assistant.ts';

function daily(s: GameState): void {
  const day = dayOf(s), d = dateOf(day);
  economyDaily(s); staffDaily(s); researchDaily(s); devDaily(s); productionDaily(s); marketingDaily(s); marketDaily(s); logisticsDaily(s); softwareDaily(s); reviewsDaily(s); serviceDaily(s); storeClose(s); financeDaily(s);
  for (const o of s.myOrders) if (o.status === 'bezahlt' && day - o.day >= 1) o.status = 'versandt'; else if (o.status === 'versandt' && day - o.day >= 4) o.status = 'geliefert';
  if (d.getUTCDate() === 1) { const m = d.getUTCMonth(); if (m % 3 === 0) quarterTax(s); competitorsMonthly(s); closeMonth(s, s.months.length); }
  if (day % 2 === 0) managersDaily(s);
}
/** Rückt die Simulation um eine Stundenzahl vor. Stunden: Store. Tage: alles andere. */
export function advance(s: GameState, hours: number): void {
  /* Ohne Ausgaben läuft nur der Store: durchgehend geöffnet, ohne Werke, Löhne und Konkurrenz. */ if (isFree(s)) { const end = s.hour + hours; for (let h = Math.floor(s.hour) + 1; h <= end; h++) { s.hour = h; if (h % 24 === 0) { reviewsDaily(s); storeClose(s); for (const p of s.products) { p.soldDays.push(0); if (p.soldDays.length > 120) p.soldDays.shift(); } } else storeHour(s, h % 24); } s.hour = end; return; }
  const end = s.hour + hours; let h = Math.floor(s.hour) + 1;
  while (h <= end && !s.bankrupt) { s.hour = h; const hd = h % 24; if (hd === 0) daily(s); else storeHour(s, hd); h++; }
  if (!s.bankrupt) s.hour = end;
}

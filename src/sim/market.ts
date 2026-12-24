import { sizeOf } from './storefit.ts';
import type { Cat, CompProduct, Competitor, Dim, GameEvent, GameState, Person, Product, Scores, Visit } from './types.ts';
import { CATS, CAT_KEYS, CHANNELS, CONTENT_LIMIT, DIMS, DIM_KEYS, FIRST, FLOOR_MATS, FURN, KIND_KEYS, KINDS, LAST, LIGHTS, MARKETS, MARKET_KEYS, SEGS, SEG_KEYS, STORE_SIZES, WALL_MATS } from './catalog.ts';
import { book, dayOf, deptOut, money, note, num, priceIn, product, season, sold30, valuation, isFree, showsMoney } from './core.ts';
import { evalProduct, frontier } from './engineering.ts';
import { chance, clamp, gauss, int, pick, range, rnd, stochRound, uid, weighted } from './rng.ts';

/* ================= Nachfrage ================= */
interface Offer { p?: Product; c?: Competitor; cp?: CompProduct; lnq: number[]; ln: number[]; brand: number; hype: number; pre: boolean }
const segW = new Map<string, number[]>();
/** Gewichte je Kategorie und Kundengruppe, normiert auf 1. */
export function weights(cat: Cat, seg: string): number[] {
  const k = cat + seg; let w = segW.get(k); if (w) return w; const b = CATS[cat].weights, g = SEGS[seg]!.w; w = DIM_KEYS.map(d => (b[d] ?? 0) * (g[d] ?? 1)); const t = w.reduce((a, x) => a + x, 0); w = w.map(x => x / t); segW.set(k, w); return w;
}
const lnScores = (z: Scores, front: number) => DIM_KEYS.map(d => Math.log(Math.max(4, z[d]) / (78 * front)));
/** Nutzen eines Angebots: Qualität gegen Marktniveau, Preis gegen Zahlungsbereitschaft, dazu Marke. */
export function utility(lnq: number, price: number, cat: Cat, seg: string, income: number, brand: number, hype = 0): number { const g = SEGS[seg]!; const ref = CATS[cat].ref.price * g.mult * Math.pow(income, 0.5); const r = Math.log(Math.max(1, price) / ref); return 4.2 * lnq - g.price * r - Math.max(0, r - 0.55) * 2.6 + g.brand * brand + hype; }
export const brandOf = (s: GameState) => (s.rep - 50) / 40;
export function reach(s: GameState, m: string): number { const shops = s.shops.filter(x => x.market === m && x.open <= dayOf(s)).reduce((a, x) => a + x.size, 0); return clamp(0.22 + Math.min(0.38, deptOut(s, 'sales') * 0.022) + Math.min(0.32, shops * 0.05 / Math.sqrt(MARKETS[m]!.share * 40)) + (s.markets[m]!.local ? 0.08 : 0), 0.1, 1); }
export const yearlyUnits = (s: GameState, cat: Cat) => CATS[cat].units * 1e6 * Math.pow(1 + CATS[cat].growth, dayOf(s) / 365);
export const eventMul = (s: GameState, cat: Cat, m: string) => s.events.reduce((a, e) => a * (e.demand && (!e.cat || e.cat === cat) && (!e.market || e.market === m) ? e.demand : 1), 1);

export function marketDaily(s: GameState): void {
  const day = dayOf(s), front = frontier(day); const trend = DIM_KEYS.map(d => s.trends[d] ?? 0); let myDay = 0;
  for (const p of s.products) { p.soldDays.push(0); if (p.soldDays.length > 120) p.soldDays.shift(); }
  for (const c of s.comps) for (const cp of c.products) cp.soldDays *= 0.967;
  const mk = MARKET_KEYS.filter(m => s.markets[m]!.open || s.comps.some(c => c.alive && c.markets.includes(m))); const brand = brandOf(s); const rch: Record<string, number> = {}; for (const m of mk) rch[m] = s.markets[m]!.open ? reach(s, m) : 0;
  for (const cat of CAT_KEYS) {
    const offers: Offer[] = [];
    const mkOffer = (z: Scores, o: Partial<Offer>): void => { const ln = lnScores(z, front); offers.push({ ln, lnq: SEG_KEYS.map(g => { const w = weights(cat, g); let q = 0; for (let i = 0; i < w.length; i++) q += w[i]! * (1 + trend[i]!) * ln[i]!; return q; }), brand: 0, hype: 0, pre: false, ...o }); };
    for (const p of s.products) if (p.spec.cat === cat && (p.status === 'live' || p.status === 'announced')) mkOffer(evalProduct(s, p).scores, { p, brand: brand + (p.ratings > 5 ? (p.rating - 3.6) * 0.6 : 0), hype: Math.min(1.1, p.hype / 90) + Math.max(0, 0.25 - (day - p.releaseDay) / 1400), pre: p.status === 'announced' });
    for (const c of s.comps) if (c.alive) for (const cp of c.products) if (cp.cat === cat) mkOffer(cp.scores, { c, cp, brand: (c.brand - 50) / 40, hype: Math.max(0, 0.35 - (day - cp.day) / 900) });
    if (!offers.length) continue; const base = yearlyUnits(s, cat) / 365 * season(cat, day) * s.econ.idx; let total = 0, me = 0; const by: Record<string, number> = {}; const want = new Map<Product, Record<string, number>>();
    for (const m of mk) {
      const M = MARKETS[m]!, mb = base * M.share * eventMul(s, cat, m); const act = offers.filter(o => o.p ? s.markets[m]!.open : o.c!.markets.includes(m)); if (!act.length) continue;
      const like = act.map(o => { let a = 0; for (const d in M.likes) { const i = DIM_KEYS.indexOf(d as Dim); a += (M.likes[d as Dim]! - 1) * 0.35 * o.ln[i]!; } return a; });
      const st = s.markets[m]!, meW = Math.min(1, st.aware) * rch[m]!;
      for (let g = 0; g < SEG_KEYS.length; g++) {
        const seg = SEG_KEYS[g]!, inc = M.income; const share = SEGS[seg]!.share * (seg === 'budget' ? Math.pow(inc, -0.5) : seg === 'premium' || seg === 'tech' ? Math.pow(inc, 0.7) : 1); const w: number[] = []; let sum = 1.4;
        for (let i = 0; i < act.length; i++) { const o = act[i]!; const pr = o.p ? priceIn(o.p, m) : o.cp!.price; const v = Math.exp(utility(o.lnq[g]! + like[i]!, pr, cat, seg, inc, o.brand, o.hype)) * (o.p ? meW * (o.pre ? 0.22 : 1) : 0.35 + o.c!.brand / 130); w.push(v); sum += v; }
        for (let i = 0; i < act.length; i++) { const o = act[i]!, q = mb * share * w[i]! / sum; total += q; if (o.p) { me += q; const r = want.get(o.p) ?? {}; r[m] = (r[m] ?? 0) + q; want.set(o.p, r); } else { by[o.c!.id] = (by[o.c!.id] ?? 0) + q; o.cp!.sold += q; o.cp!.soldDays += q / 30; const net = o.cp!.price / (1 + M.vat) * 0.9; o.c!.acc.rev += q * net; o.c!.acc.cost += q * o.cp!.cost; } }
      }
    }
    for (const [p, r] of want) for (const m in r) { const q = stochRound(s, r[m]!); if (!q) continue; if (p.status === 'announced') p.preorders[m] = (p.preorders[m] ?? 0) + q; else myDay += sellUnits(s, p, m, q); }
    const a = 0.06, sh = s.shares[cat] ?? { me: 0, by: {}, units: 0 }; sh.me += (me / Math.max(1, total) - sh.me) * a; for (const c of s.comps) sh.by[c.id] = (sh.by[c.id] ?? 0) + ((by[c.id] ?? 0) / Math.max(1, total) - (sh.by[c.id] ?? 0)) * (day < 2 ? 1 : a); sh.units = total; s.shares[cat] = sh;
  }
  /* Wartelisten bedienen, sobald Ware da ist */
  for (const p of s.products) { for (const m in p.waitlist) { const w = p.waitlist[m]!; if (w < 1) { delete p.waitlist[m]; continue; } const have = s.stock[p.id] ?? 0; if (have > 0 && p.status === 'live') { const q = Math.min(have, Math.floor(w)); p.waitlist[m] = w - q; myDay += sellUnits(s, p, m, q, true); } else p.waitlist[m] = w * 0.985; } p.hype *= 0.985; }
  s.revDays.push(Math.round(myDay)); if (s.revDays.length > 400) s.revDays.shift();
  for (const m of MARKET_KEYS) { const M = s.markets[m]!; if (!M.open) continue; M.aware = clamp(M.aware * 0.9985 + Math.min(0.0009, M.units / (MARKETS[m]!.share * 4e8)) * (s.rep / 60), 0.002, 0.98); M.fx = MARKETS[m]!.fx * clamp(M.fx / MARKETS[m]!.fx + gauss(s) * 0.0022 * (MARKETS[m]!.cur === 'EUR' ? 0 : 1) + (1 - M.fx / MARKETS[m]!.fx) * 0.004, 0.75, 1.3); }
}
/** Verkauf inkl. Lager, Steuern, Zoll, Wareneinsatz und Versand. Gibt den Nettoumsatz zurück. */
export function sellUnits(s: GameState, p: Product, m: string, want: number, fromWait = false, channel: 'umsatz' | 'store' = 'umsatz', gross?: number): number {
  const have = s.stock[p.id] ?? 0, q = Math.min(have, want); const M = MARKETS[m]!; const miss = want - q; if (miss > 0 && !fromWait && channel === 'umsatz') p.waitlist[m] = Math.min((p.waitlist[m] ?? 0) + miss * 0.35, 3e5); if (q <= 0) return 0;
  const fxAdv = M.fx / s.markets[m]!.fx; let g = gross ?? priceIn(p, m); const b = s.bundles.find(b => b.on && b.items.includes(p.id) && b.items.every(i => (s.stock[i] ?? 0) > 0)); if (b && channel === 'umsatz') { const k = Math.min(q, stochRound(s, q * 0.2)); g *= 1 - (k / q) * b.pct / 100; b.sold += k; if (k) for (const i of b.items) if (i !== p.id) { const o = product(s, i); if (o?.status === 'live' && (s.stock[i] ?? 0) >= k) unitSale(s, o, m, k, priceIn(o, m) * (1 - b.pct / 100) / (1 + M.vat) * 0.95 * fxAdv, 'umsatz'); } }
  const uc = s.unitCost[p.id] ?? 0; const net = g / (1 + M.vat) * (channel === 'store' ? 0.985 : 0.93) * (0.4 + 0.6 * fxAdv) - uc * M.tariff; return unitSale(s, p, m, q, net, channel);
}
function unitSale(s: GameState, p: Product, m: string, q: number, net: number, channel: 'umsatz' | 'store'): number {
  const uc = s.unitCost[p.id] ?? 0, day = dayOf(s); s.stock[p.id] = (s.stock[p.id] ?? 0) - q; s.invValue = Math.max(0, s.invValue - uc * q); book(s, channel, net * q); book(s, 'waren', uc * q); p.sold += q; p.soldBy[m] = (p.soldBy[m] ?? 0) + q; p.revenue += net * q; if (!p.soldDays.length) p.soldDays.push(0); p.soldDays[p.soldDays.length - 1]! += q; const mk = s.markets[m]!; mk.units += q; mk.revenue += net * q; s.stats.units += q; s.stats.revenue += net * q; s.stats.customers += q;
  if (channel === 'store') p.active += q; else { const last = s.shipments[s.shipments.length - 1], same = s.shipments.find(h => h.day === day && h.productId === p.id && h.market === m && h.state === 'queue') ?? (last?.day === day && last.productId === p.id && last.market === m && last.state === 'queue' ? last : undefined); if (same) same.qty += q; else s.shipments.push({ id: uid(s, 'sh'), day, productId: p.id, market: m, qty: q, eta: 0, state: 'queue' }); }
  return net * q;
}

/* ================= Bewertungen und Rückgaben ================= */
const REV: Record<Dim, [string, string]> = { perf: ['Läuft auch unter Last flott.', 'Wird bei Spielen schnell zäh.'], ai: ['Die KI-Funktionen sparen mir echt Zeit.', 'Von KI merkt man hier wenig.'], display: ['Das Display ist eine Wucht.', 'Das Display wirkt blass neben der Konkurrenz.'], camera: ['Fotos werden sogar abends richtig gut.', 'Die Kamera rauscht, sobald es dunkel wird.'], battery: ['Der Akku hält länger, als ich brauche.', 'Ich hänge ständig am Ladegerät.'], audio: ['Der Klang überrascht mich jeden Tag.', 'Der Ton ist flach.'], design: ['Liegt toll in der Hand und sieht edel aus.', 'Das Design wirkt altbacken.'], software: ['Die Software ist durchdacht und schnell.', 'Die Software fühlt sich unfertig an.'], build: ['Fühlt sich an wie aus einem Stück.', 'Es knarzt am Gehäuse.'], connect: ['Verbindet sich sofort mit allem.', 'Der Empfang bricht oft ab.'] };
export function extremes(z: Scores, cat: Cat, front: number): { best: Dim; worst: Dim } { let best: Dim = 'design', worst: Dim = 'design', hi = -9, lo = 9; for (const d of DIM_KEYS) { const w = CATS[cat].weights[d] ?? 0; if (w < 3) continue; const l = Math.log(z[d] / (78 * front)) * Math.sqrt(w); if (l > hi) { hi = l; best = d; } if (l < lo) { lo = l; worst = d; } } return { best, worst }; }
export function targetStars(s: GameState, p: Product): number { const e = evalProduct(s, p), f = frontier(dayOf(s)); const v = Math.log(e.overall / (78 * f)) - 0.3 * Math.log(p.price * (1 - p.discount / 100) / (CATS[p.spec.cat].ref.price * 1.05)); return clamp(3.95 + 1.7 * v - Math.max(0, p.defect - 0.02) * 9 - e.os.bugs * 0.018 - Math.min(0.5, s.ticketStats.wait * 0.03), 1, 4.95); }
export function reviewsDaily(s: GameState): void {
  const day = dayOf(s), front = frontier(day); let repW = 0, repS = 0;
  for (const p of s.products) {
    const n = p.soldDays[p.soldDays.length - 1] ?? 0; const r7 = p.soldDays.slice(-14).reduce((a, b) => a + b, 0) / 14; if (p.status !== 'live' || r7 <= 0) continue;
    const t = targetStars(s, p), add = Math.max(0.05, r7 * 0.04); p.rating = p.ratings ? (p.rating * Math.min(p.ratings, 400) + t * add) / (Math.min(p.ratings, 400) + add) : t; p.ratings += add; repW += Math.log10(1 + p.active) + 0.1; repS += (Math.log10(1 + p.active) + 0.1) * p.rating;
    if (chance(s, Math.min(0.5, 0.05 + Math.log10(1 + r7) * 0.12))) { const stars = clamp(Math.round(t + gauss(s) * 0.8), 1, 5); const e = evalProduct(s, p), x = extremes(e.scores, p.spec.cat, front); const pool = MARKET_KEYS.filter(m => s.markets[m]!.open); p.reviews.unshift({ day, stars, name: `${pick(s, FIRST)} ${pick(s, LAST)[0]}.`, market: pick(s, pool), text: stars >= 4 ? REV[x.best][0] + (chance(s, 0.4) ? ' Klare Empfehlung.' : '') : stars === 3 ? `${REV[x.best][0]} ${REV[x.worst][1]}` : chance(s, p.defect * 5) ? 'Nach zwei Wochen defekt. Immerhin reagierte der Service.' : REV[x.worst][1] }); if (p.reviews.length > 14) p.reviews.pop(); const fb = (s.feedback[p.spec.cat] ??= {}); fb[x.worst] = (fb[x.worst] ?? 0) * 0.98 + (stars < 4 ? 1 : 0.3); fb[x.best] = (fb[x.best] ?? 0) * 0.98 - (stars >= 4 ? 0.5 : 0); }
    const ret = stochRound(s, r7 * clamp(0.012 + Math.max(0, 3.9 - p.rating) * 0.022 + p.defect * 0.15, 0.005, 0.15)); if (ret > 0 && n >= 0) { p.returns += ret; p.active = Math.max(0, p.active - ret); const uc = s.unitCost[p.id] ?? 0; book(s, 'service', ret * Math.max(4, (p.revenue / Math.max(1, p.sold)) - uc * 0.55)); }
  }
  if (repW > 0) { const tgt = clamp(50 + (repS / repW - 3.5) * 34 + (s.ticketStats.sat - 70) * 0.2 + (s.tech.includes('green') ? 5 : 0) + Math.min(14, Math.log10(1 + s.stats.units) * 2), 2, 99); s.rep += (tgt - s.rep) * 0.008; }
}

/* ================= Marketing ================= */
export function campaignPower(s: GameState): number { return 1 + deptOut(s, 'mkt') * 0.06; }
export function marketingDaily(s: GameState): void {
  const day = dayOf(s), pw = campaignPower(s);
  for (const c of s.campaigns) {
    if (c.start > day || c.end <= day) continue; const ch = CHANNELS[c.channel]!; const cost = c.daily; book(s, 'marketing', cost); c.spent += cost; const segF = c.segs.length ? c.segs.reduce((a, g) => a + (ch.segs[g] ?? 0.85), 0) / c.segs.length * (1 + (6 - c.segs.length) * 0.05) : 1; const q = c.creative / 100;
    const pop = c.markets.reduce((a, m) => a + MARKETS[m]!.share, 0) || 1; let gain = 0; for (const m of c.markets) { const M = s.markets[m]!; if (!M.open) continue; const b = cost * MARKETS[m]!.share / pop, eff = b * ch.aware * pw * segF * (0.6 + 0.8 * q) / (MARKETS[m]!.share * 2.6e8 * MARKETS[m]!.income); const d = (1 - M.aware) * (1 - Math.exp(-eff)); M.aware += d; gain += d; }
    c.aware += gain; c.reach += cost / 9 * 1000 * ch.reach * pw * segF / 1.4; const p = product(s, c.productId); if (p) { const h = Math.sqrt(cost / (900 * Math.sqrt(pop * 50))) * ch.hype * segF * (0.6 + 0.8 * q) * pw * 0.42; p.hype = Math.min(100, p.hype + h * (1 - p.hype / 100)); c.sales += (p.soldDays[p.soldDays.length - 1] ?? 0) * Math.min(0.55, p.hype / 130); } else c.sales += gain * 1200;
    if (c.end === day + 1) note(s, 'info', 'Marketing', `Kampagne „${c.name}“ endet: ${num(c.reach / 1000)} Tsd. Kontakte für ${money(c.spent)}.`);
  }
  for (const p of s.products) if (p.status === 'announced' && p.releaseDay <= day) launch(s, p);
}
export function launch(s: GameState, p: Product): void {
  p.status = 'live'; p.releaseDay = dayOf(s); let pre = 0, ok = 0; for (const m in p.preorders) { const q = Math.floor(p.preorders[m]!); pre += q; const h = s.stock[p.id] ?? 0; const d = Math.min(h, q); sellUnits(s, p, m, d); ok += d; if (q > d) p.waitlist[m] = (p.waitlist[m] ?? 0) + (q - d); } p.preorders = {};
  for (const o of s.myOrders) if (o.productId === p.id && o.status === 'vorbestellt') o.status = 'bezahlt';
  note(s, 'good', 'Produkte', `${p.name} ist im Verkauf. ${pre ? `${num(ok)} von ${num(pre)} Vorbestellungen sofort beliefert.` : ''}`); for (const c of s.comps) if (c.alive && c.products.some(x => x.cat === p.spec.cat)) c.log.unshift({ day: dayOf(s), text: `Beobachtet den Start von ${p.name}.` });
}

/* ================= Wirtschaft und Ereignisse ================= */
const EVENTS: { key: string; w: number; make: (s: GameState) => Omit<GameEvent, 'id' | 'key' | 'from' | 'to'> & { d: number } }[] = [
  { key: 'short', w: 3, make: s => { const k = pick(s, ['chip', 'display', 'memory', 'battery', 'camera'] as const); return { title: `Engpass: ${KINDS[k]}`, text: `Ein Zulieferer fällt aus. ${KINDS[k]} kostet mehr und kommt unregelmäßig.`, kind: k, kindPrice: range(s, 1.2, 1.6), d: int(s, 40, 100) }; } },
  { key: 'tariff', w: 1.5, make: s => { const m = pick(s, MARKET_KEYS.filter(x => x !== 'de')); return { title: `Handelsstreit: ${MARKETS[m]!.name}`, text: 'Neue Abgaben dämpfen den Absatz.', market: m, demand: range(s, 0.72, 0.88), d: int(s, 90, 220) }; } },
  { key: 'boom', w: 2.5, make: s => { const c = pick(s, CAT_KEYS); return { title: `Nachfragewelle: ${CATS[c].plural}`, text: 'Ein Trend treibt die Verkäufe der ganzen Branche.', cat: c, demand: range(s, 1.2, 1.55), d: int(s, 45, 120) }; } },
  { key: 'dip', w: 1.5, make: s => { const c = pick(s, CAT_KEYS); return { title: `Sättigung: ${CATS[c].plural}`, text: 'Viele Haushalte warten mit dem Neukauf.', cat: c, demand: range(s, 0.7, 0.86), d: int(s, 60, 140) }; } },
  { key: 'trend', w: 3, make: s => { const d = pick(s, DIM_KEYS); return { title: `Trend: ${DIMS[d]}`, text: `Medien und Käufer achten stärker auf ${DIMS[d]}.`, dim: d, d: int(s, 120, 300) }; } },
  { key: 'fair', w: 1.2, make: s => { const m = pick(s, MARKET_KEYS); return { title: `Technikmesse: ${MARKETS[m]!.name}`, text: 'Erhöhte Aufmerksamkeit für Neuheiten.', market: m, demand: 1.3, d: 14 }; } },
  { key: 'port', w: 1.2, make: () => ({ title: 'Streik in Häfen', text: 'Bauteile kommen verspätet an.', kindPrice: 1.08, d: 25 }) },
];
export function economyDaily(s: GameState): void {
  const day = dayOf(s), e = s.econ; if (day >= e.until) { const nx = weighted(s, [{ p: 'Aufschwung', g: 1.08, w: 3 }, { p: 'Stabil', g: 1, w: 4 }, { p: 'Abkühlung', g: 0.92, w: 2.2 }, { p: 'Rezession', g: 0.8, w: 1 }], x => x.p === e.phase ? 0 : x.w); e.phase = nx.p; e.growth = nx.g; e.until = day + int(s, 150, 420); note(s, nx.g < 0.95 ? 'warn' : 'info', 'Markt', `Konjunktur: ${nx.p}. ${nx.g < 0.95 ? 'Käufer werden vorsichtiger.' : nx.g > 1 ? 'Die Kauflaune steigt.' : 'Die Nachfrage normalisiert sich.'}`); } e.idx += (e.growth - e.idx) * 0.012;
  for (const v of [...s.events]) if (v.to <= day) s.events.splice(s.events.indexOf(v), 1);
  if (day > 20 && s.events.length < 5 && chance(s, 0.011)) { const t = weighted(s, EVENTS, x => x.w), { d, ...m } = t.make(s); const ev: GameEvent = { ...m, id: uid(s, 'ev'), key: t.key, from: day, to: day + d }; s.events.push(ev); note(s, ev.demand && ev.demand > 1 ? 'good' : 'warn', 'Markt', `${ev.title}. ${ev.text}`); if (ev.kindPrice) for (const k of ev.kind ? [ev.kind] : KIND_KEYS) { const u = s.supply[k]; u.price *= ev.kindPrice; } }
  for (const v of s.events) if (v.key === 'short' && v.kind) { const u = s.supply[v.kind]; u.avail = Math.min(u.avail, 0.45); u.price = Math.max(u.price, v.kindPrice! * 0.95); }
  for (const d of DIM_KEYS) { const t = s.events.some(v => v.dim === d) ? 0.55 : d === 'ai' ? Math.min(0.5, day / 365 * 0.08) : 0; const c = s.trends[d] ?? 0; s.trends[d] = c + (t - c) * 0.02; }
}

/* ================= Konkurrenz ================= */
const COMP_DEF: { id: string; name: string; color: string; strategy: string; cash: number; brand: number; focus: Dim; cats: Partial<Record<Cat, number>>; markets: string[] | 'all'; pos: number }[] = [
  { id: 'orvex', name: 'Orvex', color: '#7a5cc4', strategy: 'Premium', cash: 60e9, brand: 90, focus: 'design', cats: { phone: 1.12, tablet: 1.12, laptop: 1.12, watch: 1.12, headphones: 1.08, desktop: 1.1, headset: 1.05 }, markets: 'all', pos: 1.42 },
  { id: 'kumo', name: 'Kumo Electronics', color: '#2f7fb8', strategy: 'Vollsortiment', cash: 45e9, brand: 82, focus: 'display', cats: { phone: 1.06, tablet: 1.04, laptop: 0.98, watch: 1.02, headphones: 1, speaker: 1, accessory: 1 }, markets: 'all', pos: 1.05 },
  { id: 'zentro', name: 'Zentro Mobile', color: '#c56a1f', strategy: 'Preisbrecher', cash: 14e9, brand: 64, focus: 'battery', cats: { phone: 0.97, tablet: 0.9, watch: 0.9, headphones: 0.86, accessory: 0.95, speaker: 0.85 }, markets: ['eu', 'de', 'cn', 'in', 'br', 'af', 'me', 'fr'], pos: 0.58 },
  { id: 'velar', name: 'Velar Systems', color: '#3b7d5a', strategy: 'Leistung', cash: 18e9, brand: 72, focus: 'perf', cats: { laptop: 1.05, desktop: 1.06, tablet: 0.9, accessory: 0.9 }, markets: 'all', pos: 0.96 },
  { id: 'nord', name: 'Nordhavn Audio', color: '#a33d5e', strategy: 'Spezialist', cash: 3e9, brand: 74, focus: 'audio', cats: { headphones: 1.13, speaker: 1.14 }, markets: ['de', 'fr', 'uk', 'eu', 'us', 'ca', 'jp', 'au', 'kr'], pos: 1.3 },
  { id: 'prisma', name: 'Prisma Reality', color: '#8a8f1c', strategy: 'Innovator', cash: 7e9, brand: 60, focus: 'ai', cats: { headset: 1.08, watch: 0.92 }, markets: ['us', 'uk', 'eu', 'de', 'jp', 'cn', 'kr'], pos: 0.9 },
];
const LINE_NAME: Record<Cat, string[]> = { phone: ['One', 'Edge', 'Core'], tablet: ['Slate', 'Tab', 'Pad'], laptop: ['Book', 'Blade', 'Air'], desktop: ['Station', 'Desk', 'Vision'], mini: ['Dot', 'Cube', 'Nano'], studio: ['Studio', 'Block', 'Forge'], watch: ['Time', 'Fit', 'Orbit'], headset: ['Lens', 'View', 'Space'], headphones: ['Aura', 'Pulse', 'Silent'], speaker: ['Sound', 'Room', 'Echoes'], accessory: ['Charge', 'Power', 'Link'], server: ['Rack', 'Core', 'Grid'], holo: ['Aura', 'Air', 'Ray'], monitor: ['Studio', 'Canvas', 'View'], tower: ['Forge', 'Tower', 'Works'], tracker: ['Eye', 'Track', 'Motion'], ring: ['Loop', 'Halo', 'Touch'], fold: ['Fold', 'Flip', 'Duo'], glasses: ['Lens', 'Iris', 'Clear'], console: ['Play', 'Arena', 'Go'], tv: ['Vision', 'Frame', 'Cinema'], drone: ['Sky', 'Wing', 'Aero'], robot: ['Mate', 'Atlas', 'Pal'], cam: ['Shot', 'Frame', 'Optic'], reader: ['Page', 'Paper', 'Read'], pad: ['Grip', 'Play', 'Pad'], keys: ['Type', 'Keys', 'Deck'], mouse: ['Glide', 'Click', 'Point'], pen: ['Pen', 'Ink', 'Line'], home: ['Home', 'Glow', 'Room'] };
export function makeCompetitors(s: GameState): Competitor[] {
  return COMP_DEF.map(d => { const c: Competitor = { id: d.id, name: d.name, color: d.color, strategy: d.strategy, cash: d.cash, brand: d.brand, tech: { ...d.cats }, focus: d.focus, products: [], markets: d.markets === 'all' ? [...MARKET_KEYS] : [...d.markets], alive: true, mktBudget: 0.06, rndShare: 0.09, revenue30: 0, profit30: 0, log: [], staff: Math.round(d.cash / 6e5), acc: { rev: 0, cost: 0 }, gens: {} }; for (const cat of Object.keys(d.cats) as Cat[]) { compLaunch(s, c, cat, 'Standard', -int(s, 20, 260)); if (cat === 'phone' || (cat === 'laptop' && d.id !== 'kumo')) compLaunch(s, c, cat, d.strategy === 'Preisbrecher' ? 'Mini' : 'Pro', -int(s, 20, 260)); } return c; });
}
const posOf = (c: Competitor) => COMP_DEF.find(d => d.id === c.id)?.pos ?? 0.9;
export function compLaunch(s: GameState, c: Competitor, cat: Cat, tier: string, day: number, priceMod = 1): CompProduct {
  const key = cat + tier, gen = (c.gens[key] ?? int(s, 6, 13)) + 1; c.gens[key] = gen; const t = c.tech[cat]! * ({ Mini: 0.82, Standard: 1, Pro: 1.17 } as Record<string, number>)[tier]!, f = frontier(Math.max(0, day)); const z = Object.fromEntries(DIM_KEYS.map(d => [d, 80 * f * t * (d === c.focus ? 1.13 : 1) * (1 + gauss(s) * 0.05)])) as Scores;
  const price = Math.round(CATS[cat].ref.price * posOf(c) * ({ Mini: 0.62, Standard: 1, Pro: 1.55 } as Record<string, number>)[tier]! * priceMod * Math.pow(1.02, Math.max(0, day) / 365) / 10) * 10 - 1; const cost = price * (c.strategy === 'Preisbrecher' ? 0.62 : c.strategy === 'Premium' ? 0.44 : 0.53) / 1.05;
  const p: CompProduct = { id: uid(s, 'cp'), cat, name: `${c.name.split(' ')[0]} ${LINE_NAME[cat][c.id.length % 3]} ${gen}${tier === 'Standard' ? '' : ' ' + tier}`, gen, tier, price, cost, scores: z, day, sold: 0, soldDays: 0 }; c.products = c.products.filter(x => !(x.cat === cat && x.tier === tier && x.gen < gen - 1)); for (const o of c.products) if (o.cat === cat && o.tier === tier) o.price = Math.round(o.price * 0.8 / 10) * 10 - 1; c.products.push(p); return p;
}
/** Monatliche Vorstandssitzung jedes Konkurrenten: Kassenlage, Marktanteile und Produktalter bestimmen die Entscheidung. */
export function competitorsMonthly(s: GameState): void {
  const day = dayOf(s); const say = (c: Competitor, t: string, pub = false) => { c.log.unshift({ day, text: t }); if (c.log.length > 24) c.log.pop(); if (pub) note(s, 'info', 'Konkurrenz', `${c.name}: ${t}`); };
  for (const c of s.comps) {
    if (!c.alive) continue; const rev = c.acc.rev, rnd_ = rev * c.rndShare, mk = rev * c.mktBudget, fix = c.staff * 5200 * 0.55, prof = rev - c.acc.cost - rnd_ - mk - fix; c.revenue30 = rev; c.profit30 = prof; c.cash += prof; if (c.cash > 4e10) c.cash -= (c.cash - 4e10) * 0.04; c.acc = { rev: 0, cost: 0 };
    const cats = Object.keys(c.tech) as Cat[]; for (const cat of cats) { const spend = rnd_ / cats.length; c.tech[cat] = clamp(c.tech[cat]! + (Math.log10(1 + spend / 1e6) * 0.0035 - 0.0075) * 0.5, 0.65, 1.35); } c.brand = clamp(c.brand + (Math.log10(1 + mk / 1e6) - 1.55) * 0.35 + (prof > 0 ? 0.05 : -0.25), 15, 96);
    if (prof < 0) { const cut = Math.round(c.staff * 0.05); c.staff -= cut; if (chance(s, 0.35)) { c.rndShare = clamp(c.rndShare - 0.01, 0.04, 0.2); say(c, `Verlust von ${money(-prof)}. Baut ${num(cut)} Stellen ab und kürzt die Forschung auf ${Math.round(c.rndShare * 100)} % vom Umsatz.`); } } else if (chance(s, 0.2)) { c.staff = Math.round(c.staff * 1.03); if (c.rndShare < 0.14) { c.rndShare += 0.008; say(c, `Guter Monat. Erhöht die Forschung auf ${Math.round(c.rndShare * 100)} % vom Umsatz.`); } }
    for (const cat of cats) {
      const mine = c.products.filter(p => p.cat === cat), sh = s.shares[cat]; const me = sh?.me ?? 0, own = sh?.by[c.id] ?? 0; const rival = s.products.filter(p => p.status === 'live' && p.spec.cat === cat && sold30(p) > 0).sort((a, b) => sold30(b) - sold30(a))[0];
      for (const tier of [...new Set(mine.map(p => p.tier))]) { const cur = mine.filter(p => p.tier === tier).sort((a, b) => b.day - a.day)[0]!, age = day - cur.day; const cyc = c.strategy === 'Preisbrecher' ? 270 : c.strategy === 'Premium' ? 365 : 330; const press = me > 0.03 ? 45 : 0; if (age > cyc - press && c.cash > 5e7) { const under = me > 0.05 && c.strategy !== 'Premium' ? 0.93 : 1; const n = compLaunch(s, c, cat, tier, day, under); say(c, `Stellt ${n.name} vor (${money(n.price)}).${press ? ` Früher als geplant, weil ${s.company} in dieser Kategorie wächst.` : ''}`, true); } else if (rival && me > 0.02 && c.strategy !== 'Premium' && cur.price > cur.cost * 1.28 && own < (sh?.by[c.id] ?? 0) + 0.001 && chance(s, 0.22) && Math.abs(Math.log(cur.price / rival.price)) < 0.5) { cur.price = Math.round(cur.price * 0.94 / 10) * 10 - 1; say(c, `Senkt ${cur.name} auf ${money(cur.price)}, um Kunden von ${rival.name} zurückzuholen.`, true); } else if (age > 200 && cur.price > cur.cost * 1.5 && chance(s, 0.1)) { cur.price = Math.round(cur.price * 0.96 / 10) * 10 - 1; say(c, `Rabatt auf ${cur.name} vor dem Generationswechsel.`); } }
      if (me > 0.06 && rival && chance(s, 0.12)) { c.tech[cat] = clamp(c.tech[cat]! + 0.012, 0.65, 1.35); c.cash -= 4e7; const e = evalProduct(s, rival), x = extremes(e.scores, cat, frontier(day)); if (c.focus !== x.worst) { c.focus = x.worst; say(c, `Greift die Schwäche von ${rival.name} an und richtet die Entwicklung auf ${DIMS[x.worst]} aus.`, true); } }
    }
    if (c.markets.length < MARKET_KEYS.length && c.cash > 1e9 && prof > 0 && chance(s, 0.05)) { const m = pick(s, MARKET_KEYS.filter(m => !c.markets.includes(m))); c.markets.push(m); c.cash -= 1.5e8; say(c, `Eröffnet den Vertrieb in ${MARKETS[m]!.name}.`, true); }
    if (c.cash > 6e9 && chance(s, 0.014)) { const free = CAT_KEYS.filter(k => !(k in c.tech)); if (free.length) { const k = weighted(s, free, x => (s.shares[x]?.me ?? 0) * 10 + CATS[x].growth * 4 + 0.1); c.tech[k] = 0.9; const n = compLaunch(s, c, k, 'Standard', day); say(c, `Steigt in den Markt für ${CATS[k].plural} ein: ${n.name}.`, true); } }
    if (c.cash < -2e8) { c.alive = false; say(c, 'Meldet Insolvenz an und verlässt den Markt.', true); }
  }
  if (s.comps.filter(c => c.alive).length < 5 && chance(s, 0.12)) { const nm = pick(s, ['Lumen Labs', 'Arcadia Devices', 'Tessel', 'Monolit', 'Quanta Nine']); if (!s.comps.some(c => c.name === nm)) { const c: Competitor = { id: uid(s, 'co'), name: nm, color: pick(s, ['#5b6f8f', '#8f5b7d', '#5b8f86']), strategy: 'Innovator', cash: 2.5e9, brand: 40, tech: {}, focus: pick(s, DIM_KEYS), products: [], markets: MARKET_KEYS.filter(() => chance(s, 0.5)), alive: true, mktBudget: 0.12, rndShare: 0.14, revenue30: 0, profit30: 0, log: [], staff: 1800, acc: { rev: 0, cost: 0 }, gens: {} }; if (!c.markets.length) c.markets = ['us']; for (const k of [pick(s, CAT_KEYS), pick(s, CAT_KEYS)]) { c.tech[k] = 1; if (!c.products.some(p => p.cat === k)) compLaunch(s, c, k, 'Standard', day); } s.comps.push(c); say(c, 'Betritt als junges Unternehmen den Markt.', true); } }
}

/* ================= Einzelne Kunden und Flagship-Store ================= */
export function makePerson(s: GameState): Person {
  const seg = weighted(s, SEG_KEYS, g => SEGS[g]!.share); const w: Partial<Scores> = {}; for (const d of DIM_KEYS) w[d] = +range(s, 0.6, 1.5).toFixed(2);
  return { id: s.nextId++, name: `${pick(s, FIRST)} ${pick(s, LAST)}`, seg, market: 'de', income: +(range(s, 0.7, 1.45)).toFixed(2), w, price: +range(s, 0.75, 1.3).toFixed(2), brand: +(gauss(s) * 0.4).toFixed(2), fav: null, owned: [], visits: 0, look: int(s, 0, 99999), age: int(s, 17, 74), mood: 0.6 };
}
/** Bewertet ein Produkt aus Sicht einer einzelnen Person. > 0 bedeutet Kaufbereitschaft. */
export function personUtility(s: GameState, h: Person, p: Product, advice = 0): number {
  const day = dayOf(s), z = evalProduct(s, p).scores, b = weights(p.spec.cat, h.seg); let q = 0, ws = 0; for (let i = 0; i < DIM_KEYS.length; i++) { const w = b[i]! * (h.w[DIM_KEYS[i]!] ?? 1); q += w * Math.log(z[DIM_KEYS[i]!] / (78 * frontier(day))); ws += w; }
  const own = h.owned.filter(o => product(s, o.p)?.spec.cat === p.spec.cat).sort((a, b) => b.day - a.day)[0]; const age = own ? (day - own.day) / 365 : 9; const replace = age < 0.4 ? -5 : age < 1.5 ? -1.6 : 0.2; const eco = Math.min(0.6, h.owned.length * 0.2);
  return utility(q / ws, showsMoney(s) ? priceIn(p, 'de') * h.price : CATS[p.spec.cat].ref.price * SEGS[h.seg]!.mult * 0.85, p.spec.cat, h.seg, MARKETS.de!.income * h.income, brandOf(s) + h.brand, Math.min(0.6, p.hype / 120)) * 0.55 + replace + eco + advice;
}
export const personBudget = (h: Person, cat: Cat) => Math.round(CATS[cat].ref.price * SEGS[h.seg]!.mult * Math.sqrt(1.15 * h.income) / h.price * 1.35 / 10) * 10;
export function storeAppeal(s: GameState): { total: number; furniture: number; variety: number; materials: number; crowd: number; slots: number; shown: number } {
  const st = s.store; let f = 0; const seen: Record<string, number> = {}; const cats = new Set<string>(); let slots = 0, shown = 0; for (const x of st.furniture) { const d = FURN[x.type]!; const n = seen[x.type] = (seen[x.type] ?? 0) + 1; f += d.appeal / Math.sqrt(n); slots += x.products.length; for (const id of x.products) { const p = product(s, id); if (p) { shown++; cats.add(p.spec.cat); } } }
  const mat = (FLOOR_MATS[st.mats.floor]!.price + WALL_MATS[st.mats.wall]!.price) / 9000 + LIGHTS[st.light]!.appeal; const S = STORE_SIZES[st.size]!, area = S.w * S.d * st.floors; const used = st.furniture.reduce((a, x) => a + sizeOf(x).w * sizeOf(x).d, 0) / area; const crowd = used > 0.3 ? -(used - 0.3) * 80 : 0; const variety = cats.size * 6 + Math.min(12, shown); return { total: clamp(12 + f + mat + variety + crowd, 0, 140), furniture: f, variety, materials: mat, crowd, slots, shown };
}
export const displayed = (s: GameState): Product[] => { const ids = new Set(s.store.furniture.flatMap(f => f.products).filter(Boolean)); return s.products.filter(p => ids.has(p.id) && p.status === 'live'); };
export function visitorsPerDay(s: GameState): number { const a = storeAppeal(s).total, S = STORE_SIZES[s.store.size]!; const cap = S.w * S.d * s.store.floors * 3.2; const hype = s.products.reduce((x, p) => x + (p.status === 'live' ? p.hype : 0), 0) / 100; const d = (14 + a * 1.1) * (0.35 + s.markets.de!.aware * 5) * (0.6 + s.rep / 125) * (1 + Math.min(1, hype)) * s.econ.idx * (displayed(s).length ? 1 : 0.4); return Math.min(cap, isFree(s) ? (30 + a * 1.6) * (displayed(s).length ? 1 : 0.3) : d); }
export function storeHour(s: GameState, h: number): void {
  const st = s.store, all = isFree(s); if (!all && (h < st.open[0] || h >= st.open[1])) return; if (all) h = 14; const day = dayOf(s), wd = new Date(Date.UTC(2027, 0, 1) + day * 864e5).getUTCDay(); if (wd === 0 && !all) return; const hrs = st.open[1] - st.open[0]; const curve = 0.6 + 0.8 * Math.sin(Math.PI * (h - st.open[0] + 0.5) / hrs); const n = stochRound(s, visitorsPerDay(s) / hrs * curve * (wd === 6 ? 1.6 : 0.95)); const show = displayed(s); const till = st.furniture.some(f => f.type === 'counter');
  const sim = Math.min(n, 30), scale = n / Math.max(1, sim); for (let i = 0; i < sim; i++) { const w = stochRound(s, scale); if (w > 0) visit(s, h, show, till, w); } st.visitsToday += n;
}
function visit(s: GameState, h: number, show: Product[], till: boolean, weight: number): void {
  let p: Person; if (s.people.length < 60 || (s.people.length < CONTENT_LIMIT.people && chance(s, 0.6))) { p = makePerson(s); s.people.push(p); } else { p = pick(s, s.people); if (chance(s, 0.05)) { s.people.splice(s.people.indexOf(p), 1); p = makePerson(s); s.people.push(p); } }
  p.visits++; let want: Dim = 'camera', hi = -1; for (const d of DIM_KEYS) { const x = (p.w[d] ?? 1) * (SEGS[p.seg]!.w[d] ?? 1); if (x > hi) { hi = x; want = d; } }
  const pool = [...show].sort(() => rnd(s) - 0.5).slice(0, 5); let best: Product | null = null, bu = -99; for (const x of pool) { const u = personUtility(s, p, x) + gauss(s) * 0.7; if (u > bu) { bu = u; best = x; } }
  const v: Visit = { id: ++s.store.seq, hour: Math.floor(s.hour / 24) * 24 + h, person: p.id, name: p.name, look: p.look, look2: p.age, path: pool.slice(0, 4).map(x => x.id), decision: 'nein', productId: best?.id ?? null, reason: '', pending: false, budget: best ? personBudget(p, best.spec.cat) : 0, wants: want };
  if (!best) v.reason = show.length ? 'Nichts Passendes gefunden.' : 'Es ist kein lieferbares Produkt ausgestellt.'; else if (bu > 0.35) { if (!till) v.reason = 'Wollte kaufen, fand aber keine Kasse.'; else if ((s.stock[best.id] ?? 0) < weight) { v.decision = 'warteliste'; best.waitlist.de = (best.waitlist.de ?? 0) + weight * 0.7; v.reason = `${best.name} war ausverkauft und wurde reserviert.`; } else { v.decision = 'kauf'; storeSale(s, p, best, weight); v.reason = `Überzeugt von ${DIMS[want]}${showsMoney(s) ? ' und Preis' : ''}.`; } }
  else if (bu > -0.55 && s.store.staff > 0) { v.decision = 'beratung'; v.pending = true; v.reason = `Schwankt bei ${best.name} und möchte Beratung.`; }
  else { const pr = priceIn(best, 'de'), b = v.budget; v.reason = pr > b && showsMoney(s) ? `${best.name} liegt über dem Budget von ${money(b)}.` : `${DIMS[extremes(evalProduct(s, best).scores, best.spec.cat, frontier(dayOf(s))).worst]} von ${best.name} überzeugt nicht.`; }
  s.store.visits.push(v); /* Beratungen, die der Spieler nicht übernimmt, erledigt das Store-Team. */
  const old = s.store.visits.filter(x => x.pending && s.hour - x.hour > 6); for (const x of old) resolveAdvice(s, x, x.productId, 0.2 + Math.min(0.5, s.store.staff * 0.06)); if (s.store.visits.length > CONTENT_LIMIT.visits) s.store.visits.splice(0, s.store.visits.length - CONTENT_LIMIT.visits);
}
export function storeSale(s: GameState, h: Person | undefined, p: Product, q: number): boolean {
  if ((s.stock[p.id] ?? 0) < q) return false; const net = sellUnits(s, p, 'de', q, false, 'store'); if (net <= 0) return false; s.store.buysToday += q; s.store.revToday += net; if (h) { h.owned.push({ p: p.id, day: dayOf(s), sat: clamp(p.rating || 3.7, 1, 5) }); if (h.owned.length > 6) h.owned.shift(); h.brand = clamp(h.brand + ((p.rating || 3.7) - 3.4) * 0.15, -1, 1.2); } return true;
}
/** Beratungsgespräch: Eine passende Empfehlung erhöht die Kaufbereitschaft, eine unpassende senkt sie. */
export function resolveAdvice(s: GameState, v: Visit, productId: string | null, skill: number): { ok: boolean; text: string } {
  v.pending = false; const h = s.people.find(x => x.id === v.person), p = product(s, productId); if (!h || !p) { v.decision = 'nein'; return { ok: false, text: 'Der Kunde ist schon gegangen.' }; }
  const over = showsMoney(s) && priceIn(p, 'de') > v.budget * 1.15; const u = personUtility(s, h, p, skill + (over ? -0.8 : 0.25)) + gauss(s) * 0.25; v.productId = p.id; if (u > 0.05 && storeSale(s, h, p, 1)) { v.decision = 'kauf'; v.reason = `Nach Beratung für ${p.name} entschieden.`; h.brand = Math.min(1.2, h.brand + 0.1); return { ok: true, text: `${h.name} kauft ${p.name}.` }; }
  v.decision = 'nein'; v.reason = over ? `${p.name} liegt über dem Budget.` : (s.stock[p.id] ?? 0) < 1 ? `${p.name} ist ausverkauft.` : `${p.name} passt nicht zu den Wünschen.`; return { ok: false, text: `${h.name} geht ohne Kauf. ${v.reason}` };
}
export function storeClose(s: GameState): void { const st = s.store; st.hist.push({ v: st.visitsToday, b: st.buysToday, r: Math.round(st.revToday) }); if (st.hist.length > 120) st.hist.shift(); st.visitsToday = st.buysToday = st.revToday = 0; void valuation; for (const x of s.shops) if (x.open <= dayOf(s)) { const u = s.products.reduce((a, p) => a + (p.status === 'live' ? (p.soldBy[x.market] ?? 0) : 0), 0); x.sales = Math.round(u * 0.3); } }

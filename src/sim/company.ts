import type { Applicant, Cat, Dept, Dim, Employee, Factory, GameState, Kind, Line, Product, Ticket } from './types.ts';
import { BRANCHES, CATS, CMS, DEPTS, DEPT_KEYS, DIM_KEYS, FIRST, KIND_KEYS, LAST, LINES, MARKETS, MARKET_KEYS, SERVICES, SHIP_LEVELS, STORE_SIZES, TECH, TRAITS, WAREHOUSE_COST } from './catalog.ts';
import { book, budgetFactor, dayOf, debt, deptOut, deptStaff, dateOf, fmtDate, isSelling, money, note, num, product, shipCapacity, shipDays, sold30, stockCap, valuation, creditLine } from './core.ts';
import { chance, clamp, gauss, int, pick, range, rnd, stochRound, uid } from './rng.ts';
import { evalProduct } from './engineering.ts';

/* ================= Personal ================= */
export function makeEmployee(s: GameState, dept: Dept, q = 1): Employee {
  const skill = clamp(Math.round(44 + gauss(s) * 13 + (q - 1) * 14), 15, 96), exp = Math.max(0, Math.round(skill / 7 + gauss(s) * 3)); const level = skill > 82 ? 3 : skill > 66 ? 2 : skill > 45 ? 1 : 0;
  return { id: uid(s, 'e'), name: `${pick(s, FIRST)} ${pick(s, LAST)}`, dept, skill, exp, salary: Math.round(DEPTS[dept].salary * (0.55 + skill / 110) * (1 + level * 0.06) / 50) * 50, sat: Math.round(range(s, 62, 82)), hours: 40, level, trait: pick(s, Object.keys(TRAITS)), talent: pick(s, ['Lernt schnell', 'Führungsstark', 'Detailgenau', 'Kreativ', 'Belastbar', 'Verhandlungsstark']), hired: dayOf(s), lead: false, training: 0, perf: 50 };
}
export function makeApplicant(s: GameState, dept?: Dept): Applicant {
  const e = makeEmployee(s, dept ?? pick(s, DEPT_KEYS), 1 + Math.min(0.9, deptOut(s, 'hr') * 0.09) + (s.rep - 50) / 160); return { ...e, id: uid(s, 'a'), interviewed: false, expires: dayOf(s) + int(s, 14, 35), ask: Math.round(e.salary * range(s, 0.94, 1.16) / 50) * 50 };
}
export function staffDaily(s: GameState): void {
  const hr = Math.min(10, deptOut(s, 'hr') * 1.6), day = dayOf(s), weekend = [0, 6].includes(dateOf(day).getUTCDay()); let pay = 0;
  const mood = s.cash < 0 ? -14 : 0; const quitters: Employee[] = [];
  for (const e of s.staff) {
    pay += e.salary / 30; const fair = DEPTS[e.dept].salary * (0.55 + e.skill / 110) * (1 + e.level * 0.06); const t = TRAITS[e.trait];
    const target = clamp(60 + (e.salary / fair - 1) * 70 - Math.max(0, e.hours - 40) * 1.9 + Math.max(0, 40 - e.hours) * 0.7 + (t?.sat ?? 0) + hr + mood + (s.rep - 50) * 0.12 - Math.max(0, (day - e.hired) / 365 - 2 - e.level) * 3, 0, 100);
    e.sat += (target - e.sat) * 0.02 + gauss(s) * 0.25; e.sat = clamp(e.sat, 0, 100);
    if (e.training > 0) { e.training--; if (!e.training) { e.skill = Math.min(99, e.skill + int(s, 4, 8)); note(s, 'good', 'Personal', `${e.name} hat die Weiterbildung abgeschlossen (Qualifikation ${Math.round(e.skill)}).`); } }
    else if (!weekend) { e.skill = Math.min(99, e.skill + 0.012 * (1 - e.skill / 105) * (e.talent === 'Lernt schnell' ? 1.8 : 1)); e.exp += 1 / 260; }
    e.perf += ((e.skill * 0.6 + e.sat * 0.4) + gauss(s) * 6 - e.perf) * 0.03;
    if (e.name === s.founder) e.sat = Math.max(e.sat, 70); if (e.sat < 34 && chance(s, 0.012)) quitters.push(e);
  }
  for (const q of quitters) { s.staff.splice(s.staff.indexOf(q), 1); note(s, 'warn', 'Personal', `${q.name} (${DEPTS[q.dept].name}) hat gekündigt. Die Zufriedenheit lag bei ${Math.round(q.sat)} %.`); }
  book(s, 'personal', pay * 1.21); let bud = 0; for (const d of DEPT_KEYS) bud += s.depts[d].budget / 30; book(s, 'abteilung', bud);
  s.applicants = s.applicants.filter(a => a.expires > day); if (s.applicants.length < 40 && chance(s, 0.32 + Math.min(0.5, deptOut(s, 'hr') * 0.08))) s.applicants.push(makeApplicant(s));
}

/* ================= Forschung ================= */
export function researchDaily(s: GameState): void {
  let pts = deptOut(s, 'rnd'); if (!s.research.active && s.research.queue.length) startNext(s);
  const n = (s.research.active ? 1 : 0) + s.custom.length; if (!n) return; const each = pts / n; pts = 0;
  if (s.research.active) { const t = TECH[s.research.active]!; s.research.done += each; book(s, 'forschung', each * 900); if (s.research.done >= t.cost) { s.tech.push(t.id); s.branch[t.branch] = (s.branch[t.branch] ?? 0) + 1; note(s, 'good', 'Forschung', `Erforscht: ${t.name}. ${t.text}`); s.research = { ...s.research, active: null, done: 0 }; startNext(s); } }
  for (const c of [...s.custom]) {
    c.done += each + c.budget / 30 / 2200; book(s, 'forschung', c.budget / 30 + each * 900);
    if (c.done >= c.work) {
      s.custom.splice(s.custom.indexOf(c), 1); const luck = rnd(s) + deptStaff(s, 'rnd').reduce((a, e) => Math.max(a, e.skill), 0) / 400; const dims: Record<string, Dim[]> = { chip: ['perf', 'ai'], display: ['display'], camera: ['camera'], energy: ['battery'], radio: ['connect'], audio: ['audio'], material: ['design', 'build'], software: ['software', 'ai'], production: [], category: ['design'] };
      const ok = luck > 0.16 * c.ambition; if (!ok) { note(s, 'warn', 'Forschung', `„${c.name}“ brachte kein verwertbares Ergebnis. Die Erkenntnisse beschleunigen das nächste Projekt in diesem Feld.`); s.branch[c.branch] = (s.branch[c.branch] ?? 0) + 0.5; continue; }
      const big = luck > 0.95; const v = +(c.ambition * range(s, 0.9, 1.5) * (big ? 2 : 1)).toFixed(1); const ds = dims[c.branch] ?? []; const dim = ds.length ? pick(s, ds) : pick(s, ['cost', 'defect'] as const); const val = dim === 'defect' ? v * 3 : v;
      s.patents.unshift({ id: uid(s, 'pt'), name: c.name, branch: c.branch, dim, value: val, day: dayOf(s) }); s.branch[c.branch] = (s.branch[c.branch] ?? 0) + 1;
      note(s, 'good', 'Forschung', `${big ? 'Durchbruch' : 'Patent'}: „${c.name}“ (${BRANCHES[c.branch]}). ${dim === 'cost' ? `Materialkosten −${val} %` : dim === 'defect' ? `Fehlerquote −${val.toFixed(1).replace('.', ',')} %` : `+${val} % in allen Produkten`}.`);
    }
  }
}
function startNext(s: GameState): void { while (s.research.queue.length) { const id = s.research.queue.shift()!; if (!s.tech.includes(id) && TECH[id]!.req.every(r => s.tech.includes(r))) { s.research.active = id; s.research.done = 0; return; } } }

/* ================= Entwicklung ================= */
export function devDaily(s: GameState): void {
  const day = dayOf(s), comps = s.components.filter(c => c.status === 'dev'), prods = s.products.filter(p => p.status === 'dev'); const n = comps.length + prods.length;
  if (n) {
    const e = deptOut(s, 'hw') / n;
    for (const c of comps) { c.done += e; book(s, 'entwicklung', e * 420); if (c.done >= c.work) { c.status = 'ready'; note(s, 'good', 'Hardware', `Bauteil „${c.name}“ ist serienreif.`); } }
    for (const p of prods) { p.done += e; book(s, 'entwicklung', e * 420 + p.testing * 120); if (p.done >= p.work) { p.status = 'ready'; p.readyDay = day; p.defect = evalProduct(s, p).defect; note(s, 'good', 'Produkte', `${p.name} ist fertig entwickelt. Produktion und Ankündigung können beginnen.`); } }
  }
  const vs = s.os.flatMap(o => o.versions.filter(v => v.status === 'dev').map(v => ({ o, v }))), apps = s.apps.filter(a => a.status === 'dev'), m = vs.length + apps.length + (s.serviceDev ? 1 : 0); const sw = deptOut(s, 'sw');
  if (m) {
    const e = sw / m;
    for (const { o, v } of vs) { if (v.done >= v.work) continue; v.done += e; if (v.done >= v.work) note(s, 'good', 'Software', `${o.name} ${v.ver} ist bereit zur Veröffentlichung.`); }
    for (const a of apps) { a.done += e; if (a.done >= a.work) { a.status = 'live'; a.dirty = false; note(s, 'good', 'Software', `App „${a.name}“ ${a.ver}.0 ist im App Store.`); } }
    if (s.serviceDev) { s.serviceDev.done += e; if (s.serviceDev.done >= s.serviceDev.work) { const id = s.serviceDev.id; s.services[id] = (s.services[id] ?? 0) + 1; s.serviceDev = null; note(s, 'good', 'Software', `Dienst „${SERVICES[id]!.name}“ ist jetzt auf Stufe ${s.services[id]}.`); } }
  }
}

/* ================= Software-Betrieb ================= */
export function softwareDaily(s: GameState): void {
  const active = s.products.reduce((a, p) => a + p.active, 0); let own = 0;
  for (const o of s.os) {
    const v = o.versions.find(x => x.id === o.live); if (!v) continue; const users = s.products.reduce((a, p) => a + (p.spec.osId === o.id ? p.active : 0), 0); own += users;
    o.crashes = +(v.bugs * 0.9 + (v.channel === 'beta' ? 6 : 0)).toFixed(1); v.found = Math.min(Math.round(v.bugs), v.found + stochRound(s, Math.min(3, v.bugs * Math.log10(10 + users) * 0.012)));
    const sec = 34 + ['secure', 'sandbox', 'find'].filter(f => v.features.includes(f)).length * 18, prv = 40 + (v.features.includes('privacy') ? 34 : 0) + (v.features.includes('sandbox') ? 14 : 0) - (v.features.includes('habits') ? 6 : 0); const age = (dayOf(s) - v.day) / 365;
    o.security = clamp(sec - age * 14 - v.bugs, 2, 100); o.privacy = clamp(prv, 5, 100);
    if (users > 5000 && chance(s, (100 - o.security) / 100 * 0.0016)) { s.rep = Math.max(5, s.rep - 5); const c = Math.min(users * 3, 6e6); book(s, 'service', c); note(s, 'bad', 'Software', `Sicherheitslücke in ${o.name} ${v.ver}. Schaden ${money(c)}, das Ansehen sinkt. Ein Update mit Sicherheitsfunktionen hilft.`); }
  }
  s.thirdApps += ((Math.pow(own + active * 0.15, 0.62) * 3.4) - s.thirdApps) * 0.006; if (s.thirdApps < 1 && own === 0) s.thirdApps = 0;
  let inc = s.thirdApps * 0.35 + own * 0.0035, srv = 0; for (const [id, l] of Object.entries(s.services)) if (l) { const d = SERVICES[id]!; inc += active * d.fee * (0.4 + l * 0.2) / 30; srv += 40 + active * d.server * (0.7 + l * 0.15) / 30; }
  for (const a of s.apps) if (a.status === 'live') { const t = own * 0.12 * Math.min(1.4, a.blocks.length / 5 + (a.script ? 0.35 : 0)) * (a.price ? 0.12 : 1); const nw = Math.max(0, (t - a.users) * 0.03); a.users += nw; a.rating += (clamp(2.8 + a.blocks.length * 0.22 + (a.script ? 0.5 : 0) + a.ver * 0.08 - a.price * 0.06, 1, 4.9) - a.rating) * 0.05; inc += nw * a.price * 0.85; }
  if (inc > 0.01) book(s, 'dienste', inc); if (srv > 0.01) book(s, 'server', srv);
}

/* ================= Produktion ================= */
export const lineNeed = (f: Factory) => f.lines.reduce((a, l) => a + (l.on ? LINES[l.type]!.workers : 0), 0);
export function lineCap(s: GameState, f: Factory, l: Line, cat?: Cat): number {
  const need = lineNeed(f), staff = need ? Math.min(1, f.workers / need) : 0; return LINES[l.type]!.cap * staff * (0.35 + 0.65 * l.condition / 100) * Math.min(1.35, 0.92 + deptOut(s, 'prod') * 0.035) / (cat ? CATS[cat].minutes : 1);
}
export function factoryDefect(s: GameState, f: Factory, l: Line): number { return LINES[l.type]!.defect * (1.25 - f.qc * 0.09 - Math.min(0.35, deptOut(s, 'qc') * 0.045)) * (1 + (100 - l.condition) / 130) * (s.tech.includes('inspect') ? 0.67 : 1); }
export function supplyLimit(s: GameState, p: Product): { f: number; kind?: Kind } { let f = 1, kind: Kind | undefined; for (const k of KIND_KEYS) if (p.spec.parts[k]) { const u = s.supply[k]; const a = u.buffer > 0.5 ? 1 : u.avail; if (a < f) { f = a; kind = k; } } return { f, kind }; }
export function addStock(s: GameState, p: Product, qty: number, unit: number): void { const have = s.stock[p.id] ?? 0, old = s.unitCost[p.id] ?? unit; s.unitCost[p.id] = (old * have + unit * qty) / Math.max(1, have + qty); s.stock[p.id] = have + qty; s.invValue += unit * qty; }
export const learn = (p: Product) => clamp(1 - Math.log10(1 + p.sold / 3000) * 0.055, 0.78, 1);
export function productionDaily(s: GameState): void {
  const day = dayOf(s); const used = new Set<Kind>();
  for (const f of s.factories) {
    if (f.ready > day) continue; if (f.ready === day) note(s, 'good', 'Produktion', `${f.name} nimmt den Betrieb auf.`);
    const M = MARKETS[f.market]!; const upkeep = f.workers * f.wage * 1.2 / 30 + f.halls * 420 + f.maint / 30 + f.qc * 90; f.spend += upkeep; book(s, 'fabrik', upkeep); void M;
    for (const l of f.lines) {
      const T = LINES[l.type]!; l.today = 0; const care = f.maint / Math.max(1, f.lines.length) / (T.price * 0.012); l.condition = clamp(l.condition - (l.on && l.productId ? 0.13 : 0.03) + Math.min(0.16, care * 0.13), 10, 100);
      if (!l.on || !l.productId) continue; const p = product(s, l.productId); if (!p || !['ready', 'announced', 'live'].includes(p.status)) continue; if (l.retool > 0) { l.retool--; continue; }
      if (p.limit && (p.sold + (s.stock[p.id] ?? 0)) >= p.limit) continue; const inbound = f.lines.length > 1 ? 0 : 0; const room = l.targetStock - (s.stock[p.id] ?? 0) - inbound; if (room <= 0) continue;
      if (chance(s, (100 - l.condition) / 100 * 0.02)) { l.retool = 2; note(s, 'warn', 'Produktion', `Maschinenausfall in ${f.name}, ${l.name}. Zwei Tage Stillstand. Mehr Wartung beugt vor.`); continue; }
      const sup = supplyLimit(s, p); let q = stochRound(s, Math.min(room, lineCap(s, f, l, p.spec.cat) * sup.f)); if (p.limit) q = Math.min(q, p.limit - p.sold - (s.stock[p.id] ?? 0)); if (q <= 0) continue; for (const k of KIND_KEYS) if (p.spec.parts[k]) used.add(k);
      const e = evalProduct(s, p), fd = factoryDefect(s, f, l); const scrap = stochRound(s, q * Math.min(0.3, e.defect * fd * (0.25 + f.qc * 0.13))); const good = q - scrap; const unit = (e.material * learn(p) + e.assembly * 0.45) * q / Math.max(1, good); const cost = unit * good + T.energy * M.wage / 3600; if (s.cash - cost < -creditLine(s) * 0.4) continue;
      book(s, 'produktion', unit * good); book(s, 'fabrik', T.energy * 0.6); f.spend += T.energy * 0.6; addStock(s, p, good, unit); p.defect += (e.defect * fd * (1 - f.qc * 0.12) - p.defect) * 0.08; l.today = good; l.made += good; f.made += good; f.scrap += scrap;
    }
  }
  for (const o of [...s.cm]) if (o.eta <= day) { s.cm.splice(s.cm.indexOf(o), 1); const p = product(s, o.productId); if (!p) continue; addStock(s, p, o.qty, o.unit); p.defect += (evalProduct(s, p).defect * CMS[o.cm]!.defect - p.defect) * 0.4; note(s, 'good', 'Produktion', `${CMS[o.cm]!.name} hat ${num(o.qty)} × ${p.name} geliefert.`); }
  for (const k of KIND_KEYS) { const u = s.supply[k]; if (u.avail < 0.97 && used.has(k)) u.buffer = Math.max(0, u.buffer - (1 - u.avail)); else if (u.avail >= 0.97) u.buffer += (s.bufferDays - u.buffer) * 0.08; u.price += (1 - u.price) * 0.01 + gauss(s) * 0.0025; u.avail += (1 - u.avail) * 0.03; }
}

/* ================= Logistik ================= */
export function logisticsDaily(s: GameState): void {
  const day = dayOf(s); let cap = shipCapacity(s), cost = 0;
  for (const h of s.shipments) {
    if (h.state === 'queue' && cap > 0) { const M = MARKETS[h.market]!; if (h.qty <= cap) { cap -= h.qty; } else { const rest = h.qty - cap; s.shipments.push({ ...h, id: uid(s, 'sh'), qty: rest }); h.qty = cap; cap = 0; } h.state = 'transit'; h.eta = day + shipDays(s, M.region, M.ship); const p = product(s, h.productId); cost += h.qty * (1.2 + M.ship * 0.35) * Math.pow((p ? CATS[p.spec.cat].ref.weight : 200) / 200, 0.55) * SHIP_LEVELS[s.shipLevel]!.cost; }
    else if (h.state === 'transit' && h.eta <= day) { h.state = 'done'; const p = product(s, h.productId); if (p) { p.active += h.qty; const late = h.eta - h.day; if (late > 16) p.rating = Math.max(1, p.rating - 0.0015 * Math.min(20, late - 16)); } }
  }
  if (s.shipments.length > 220) { const open = s.shipments.filter(h => h.state !== 'done'), done = s.shipments.filter(h => h.state === 'done').slice(-60); s.shipments = [...done, ...open]; }
  let units = 0; for (const id in s.stock) units += s.stock[id]!; const over = Math.max(0, units - stockCap(s)); cost += units * 0.012 + over * 0.06 + s.warehouses.length * WAREHOUSE_COST / 30 + s.bufferDays * 60; book(s, 'lager', cost);
}

/* ================= Kundenservice ================= */
const TICKET_TEXT: Record<Ticket['kind'], string[]> = {
  defekt: ['Das {p} startet nicht mehr. Ich brauche es täglich für die Arbeit.', 'Seit gestern flackert die Anzeige am {p}.', 'Der Akku meines {p} hält nur noch zwei Stunden.', 'Mein {p} wird sehr heiß und schaltet sich ab.'], rueckgabe: ['Das {p} passt nicht zu mir. Ich möchte es zurückgeben.', 'Das {p} war ein Geschenk, das doppelt kam.'], beschwerde: ['Ich warte seit Tagen auf eine Antwort zu meinem {p}.', 'Für diesen Preis habe ich vom {p} mehr erwartet.'], beratung: ['Lohnt sich der Umstieg auf das {p}?', 'Welche Speichergröße empfehlen Sie beim {p}?'], bestellung: ['Meine Bestellung ({p}) steht noch auf „bezahlt“.', 'Ich habe beim {p} die falsche Farbe gewählt.'],
};
export function serviceDaily(s: GameState): void {
  let inflow = 0, repairs = 0;
  for (const p of s.products) { if (p.active <= 0) continue; const def = p.active * p.defect / 365, ask = p.active * 0.00035; const inW = def * Math.min(1, s.policy.warranty / 2.6); inflow += def + ask; repairs += inW * (s.unitCost[p.id] ?? evalProduct(s, p).unit) * 0.38; p.active = Math.max(0, p.active * (1 - 1 / (365 * 3.4)) - def * 0.08); }
  const cap = deptOut(s, 'service') * 16; s.backlog += inflow; const solved = Math.min(s.backlog, cap); s.backlog -= solved; s.ticketStats.solved += solved; s.ticketStats.wait += ((s.backlog / Math.max(1, cap)) - s.ticketStats.wait) * 0.15;
  const target = clamp(88 - s.ticketStats.wait * 6 + s.policy.goodwill * 3 + (s.policy.warranty - 2) * 2, 5, 99); s.ticketStats.sat += (target - s.ticketStats.sat) * 0.04;
  if (repairs > 0) { const fromSpares = Math.min(s.spares, repairs * 0.5); s.spares -= fromSpares; book(s, 'service', repairs - fromSpares * 0.6 + solved * (0.8 + s.policy.goodwill * 0.9)); }
  if (inflow > 0 && s.tickets.length < 24 && chance(s, Math.min(0.75, 0.15 + inflow / 60))) { const ps = s.products.filter(p => p.active > 0); const p = pick(s, ps); const kind = pick(s, ['defekt', 'defekt', 'rueckgabe', 'beschwerde', 'beratung', 'bestellung'] as const); s.tickets.push({ id: uid(s, 't'), day: dayOf(s), kind, name: `${pick(s, FIRST)} ${pick(s, LAST)}`, productId: p.id, text: pick(s, TICKET_TEXT[kind]).replace('{p}', p.name), market: pick(s, MARKET_KEYS.filter(m => s.markets[m]!.open)), warranty: chance(s, 0.75) }); }
  for (const t of [...s.tickets]) if (dayOf(s) - t.day > 21) { s.tickets.splice(s.tickets.indexOf(t), 1); s.rep = Math.max(1, s.rep - 0.12); }
}

/* ================= Finanzen ================= */
export function financeDaily(s: GameState): void {
  for (const l of [...s.loans]) { const i = l.left * l.rate / 365, r = Math.min(l.left, l.monthly / 30); book(s, 'zinsen', i); book(s, 'kapital', -r); l.left -= r; if (l.left < 1) { s.loans.splice(s.loans.indexOf(l), 1); note(s, 'good', 'Finanzen', `Ein Kredit über ${money(l.amount)} ist vollständig getilgt.`); } }
  if (s.cash < 0) book(s, 'zinsen', -s.cash * 0.14 / 365); const dep = s.assets * 0.1 / 365; s.assets -= dep; book(s, 'afa', dep);
  let rent = STORE_SIZES[s.store.size]!.rent * (0.7 + 0.3 * s.store.floors) / 30 + 260 + s.staff.length * 9 + s.store.staff * 2900 * 1.2 / 30; for (const x of s.shops) if (x.open <= dayOf(s)) rent += x.size * 14000 * (0.5 + MARKETS[x.market]!.income * 0.5) / 30; book(s, 'miete', rent);
  s.cashDays.push(Math.round(s.cash)); if (s.cashDays.length > 400) s.cashDays.shift();
  if (s.cash < -creditLine(s)) { s.overdraftDays++; if (s.overdraftDays === 1 || s.overdraftDays === 15) note(s, 'bad', 'Finanzen', `Der Kreditrahmen ist überzogen. In ${45 - s.overdraftDays} Tagen droht die Insolvenz.`); if (s.overdraftDays >= 45 && !s.bankrupt) { s.bankrupt = true; s.paused = true; note(s, 'bad', 'Finanzen', 'Das Unternehmen ist zahlungsunfähig.'); } } else s.overdraftDays = Math.max(0, s.overdraftDays - 2);
}
export function quarterTax(s: GameState): void {
  const p = s.quarterProfit; s.quarterProfit = 0; if (p <= 0) { s.taxLoss -= p; return; } const use = Math.min(s.taxLoss, p * 0.7); s.taxLoss -= use;
  let rev = 0, w = 0; for (const m of MARKET_KEYS) { rev += s.markets[m]!.revenue; w += s.markets[m]!.revenue * MARKETS[m]!.tax; } const rate = (rev ? w / rev : 0.3) * (1 - Math.min(0.12, deptOut(s, 'fin') * 0.02)); const t = (p - use) * rate; book(s, 'steuern', t); s.quarterProfit = 0; note(s, 'info', 'Finanzen', `Quartalssteuer: ${money(t)} auf ${money(p)} Gewinn (Satz ${Math.round(rate * 100)} %, Verlustvortrag verrechnet).`);
}
export function closeMonth(s: GameState, m: number): void {
  const by: Record<string, number> = {}; for (const k in s.ledger) by[k] = Math.round(s.ledger[k]!); s.ledger = {}; const revenue = (by.umsatz ?? 0) + (by.store ?? 0) + (by.dienste ?? 0) + (by.sonstig ?? 0); const skip = ['produktion', 'invest', 'kapital']; let profit = 0; for (const k in by) if (!skip.includes(k)) profit += by[k]!;
  const d = dateOf(dayOf(s) - 1); let me = 0, n = 0; for (const c of Object.values(s.shares)) if (c!.me > 0) { me += c!.me; n++; }
  s.months.push({ m, label: d.toLocaleDateString('de-DE', { month: 'short', year: '2-digit', timeZone: 'UTC' }), by, revenue, profit, cash: Math.round(s.cash), value: 0, units: s.products.reduce((a, p) => a + sold30(p), 0), share: n ? me / n : 0 }); s.months[s.months.length - 1]!.value = Math.round(valuation(s)); if (s.months.length > 240) s.months.shift();
  note(s, profit >= 0 ? 'good' : 'info', 'Finanzen', `Monatsabschluss ${s.months[s.months.length - 1]!.label}: Umsatz ${money(revenue)}, Ergebnis ${money(profit)}.`);
}
/** Tagesaktuelle Kennzahlen je Abteilung für die Übersicht. */
export function deptKpis(s: GameState, d: Dept): [string, string][] {
  const o = deptOut(s, d), a = s.products.filter(isSelling);
  const m: Record<Dept, [string, string][]> = {
    exec: [['Führungsbonus', `+${Math.round(Math.min(30, o * 5))} %`], ['Unternehmenswert', money(valuation(s))]], rnd: [['Forschungspunkte pro Tag', o.toFixed(1).replace('.', ',')], ['Technologien', String(s.tech.length)]], hw: [['Entwicklungspunkte pro Tag', o.toFixed(1).replace('.', ',')], ['Laufende Projekte', String(s.products.filter(p => p.status === 'dev').length + s.components.filter(c => c.status === 'dev').length)]], sw: [['Softwarepunkte pro Tag', o.toFixed(1).replace('.', ',')], ['Offene Fehler', String(Math.round(s.os.reduce((x, y) => x + (y.versions.find(v => v.id === y.live)?.bugs ?? 0), 0)))]],
    prod: [['Durchsatzbonus', `${Math.round((Math.min(1.35, 0.92 + o * 0.035) - 1) * 100)} %`], ['Heute gefertigt', num(s.factories.reduce((x, f) => x + f.lines.reduce((y, l) => y + l.today, 0), 0))]], qc: [['Fehlersenkung', `−${Math.round(Math.min(35, o * 4.5))} %`], ['Mittlere Fehlerquote', a.length ? `${(a.reduce((x, p) => x + p.defect, 0) / a.length * 100).toFixed(1).replace('.', ',')} %` : 'noch keine']], mkt: [['Kampagnenwirkung', `+${Math.round(o * 6)} %`], ['Aktive Kampagnen', String(s.campaigns.filter(c => c.end > dayOf(s)).length)]], sales: [['Vertriebsreichweite', `${Math.round(Math.min(1, 0.3 + o * 0.035) * 100)} %`], ['Verkäufe 30 Tage', num(s.products.reduce((x, p) => x + sold30(p), 0))]],
    service: [['Tickets pro Tag', num(o * 16)], ['Rückstand', num(s.backlog)]], fin: [['Schulden', money(debt(s))], ['Steuervorteil', `−${Math.round(Math.min(12, o * 2))} %`]], hr: [['Zufriedenheit', `${Math.round(s.staff.reduce((x, e) => x + e.sat, 0) / Math.max(1, s.staff.length))} %`], ['Bewerbungen', String(s.applicants.length)]], log: [['Versand pro Tag', num(shipCapacity(s))], ['Wartend', num(s.shipments.reduce((x, h) => x + (h.state === 'queue' ? h.qty : 0), 0))]],
  }; return m[d];
}
export { budgetFactor, fmtDate, DIM_KEYS };

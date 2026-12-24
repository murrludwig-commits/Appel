import type { Cat, ComponentDesign, Dim, GameState, Kind, Param, Params, Product, ProductSpec, Scores, XY } from './types.ts';
import { healthAcc, healthLoad, isHealth, SENSE_KEYS, SENSES } from './health.ts';
import { CATS, DIM_KEYS, FEATURE, FIELDS, FREE_MAX, FREE_TECH, KINDS, KIND_KEYS, MATERIALS, PLATFORMS, SUPPLIER, TIER_NAMES, type Field } from './catalog.ts';
import { clamp } from './rng.ts';
import { gearOf, isLand } from './gear.ts';
import { aiEffect, ownEffect } from './smart.ts';
import { balanceBays, chipRole, defHolo, holoStats, rackIssues, rackOf, hasBays, starterBays, towerBays } from './rack.ts';

/** Technisches Niveau „Oberklasse“ steigt jedes Jahr um 8 %. Alle Werte: 100 = Flaggschiff im Startjahr. */
export const frontier = (day: number) => Math.pow(1.08, day / 365);
const has = (s: { tech: string[] }, t?: string) => !t || s.tech.includes(t);

export function fieldMax(f: Field, tech: string[]): number {
  let m = f.max ?? 0; for (const [t, v] of f.caps ?? []) if (tech.includes(t)) m = Math.max(m, v); if (tech.includes(FREE_TECH)) for (const k of KIND_KEYS) if (FIELDS[k].includes(f)) m = Math.max(m, FREE_MAX[k]?.[f.key] ?? 0); return m;
}
/** Prüft Parameter gegen den Forschungsstand und gibt die Verstöße im Klartext zurück. */
export function checkParams(s: GameState, kind: Kind, p: Params): string[] {
  const out: string[] = [];
  for (const f of FIELDS[kind]) {
    const v = p[f.key];
    if (f.type === 'range') { /* Ältere Teile kennen neue Einstellungen noch nicht */ if (v === undefined) continue; const n = Number(v), m = fieldMax(f, s.tech); if (!(n >= (f.min ?? 0) && n <= m + 1e-9)) out.push(`${f.label}: erlaubt sind ${f.min} bis ${m}${f.unit ? ' ' + f.unit : ''}.`); }
    else if (f.type === 'select') { const o = f.opts!.find(o => o.v === String(v)); if (!o) out.push(`${f.label}: ungültige Auswahl.`); else if (!has(s, o.tech)) out.push(`${f.label}: ${o.label} ist noch nicht erforscht.`); }
    else if (v && !has(s, f.tech)) out.push(`${f.label} ist noch nicht erforscht.`);
  }
  return out;
}
/** Zulieferteile altern nicht: Jedes Jahr rücken sie technisch nach. */
export function supplierPart(kind: Kind, tier: number, year: number): ComponentDesign {
  const p: Params = { ...SUPPLIER[kind][tier] };
  for (const f of FIELDS[kind]) {
    const v = p[f.key]!;
    if (f.type === 'range') {
      const top = Math.max(f.max ?? 0, ...(f.caps ?? []).map(c => c[1])); const step = f.step ?? 1;
      if (f.key === 'arch') p.arch = Math.min(6, Number(v) + Math.floor(year / 2)); else if (Number(v) > 0) p[f.key] = +(clamp(Math.round(Number(v) * Math.pow(1.07, year) / step) * step, f.min ?? 0, top)).toFixed(2);
    } else if (f.type === 'select' && !['cell', 'video', 'wifi'].includes(f.key)) {
      const i = f.opts!.findIndex(o => o.v === v); p[f.key] = f.opts![Math.min(f.opts!.length - 1, i + Math.floor((year + tier) / 3) - (tier === 2 ? 0 : 0) * 1)]!.v;
    }
  }
  if (year === 0) Object.assign(p, SUPPLIER[kind][tier]);
  return { id: `sup:${kind}:${tier}:${year}`, name: `${KINDS[kind]} ${TIER_NAMES[tier]}${year ? ' ' + (2027 + year) : ''}`, kind, params: p, origin: 'supplier', status: 'ready', work: 0, done: 0, day: year * 365, tier };
}
const supCache = new Map<string, ComponentDesign>();
export function getPart(s: GameState, id: string | undefined): ComponentDesign | null {
  if (!id) return null;
  if (id.startsWith('sup:')) { let c = supCache.get(id); if (!c) { const [, k, t, y] = id.split(':'); if (!(k! in SUPPLIER)) return null; c = supplierPart(k as Kind, +t!, +y!); supCache.set(id, c); } return c; }
  return s.components.find(c => c.id === id) ?? null;
}
/** Maßgrenzen einer Geräteart. Beim freien Gestalten deutlich weiter. */
/** Realistische Maße je Geräteart. Nur wer sie in den Einstellungen abschaltet, darf weit darüber hinaus. */
export function limits(s: { money?: number; wild?: boolean }, cat: Cat): { w: number[]; h: number[]; d: number[]; diag?: number[]; wh: number[]; ram: number[]; stor: number[] } { const C = CATS[cat]; if ((s.money ?? 2) >= 2) return C; const g = (r: readonly number[], a: number, b: number) => [+(r[0]! * a).toFixed(1), Math.round(r[1]! * b)], more = (l: readonly number[], to: number) => { const o = [...l]; while (o.at(-1)! > 0 && o.at(-1)! * 2 <= to) o.push(o.at(-1)! * 2); return o; }; if (!s.wild) return { ...C, ram: more(C.ram, C.ram.at(-1)! * 2), stor: more(C.stor, C.stor.at(-1)! * 2) }; return { w: g(C.w, 0.4, 3), h: g(C.h, 0.4, 3), d: g(C.d, 0.3, 8), ...(C.diag ? { diag: g(C.diag, 0.4, 3) } : {}), wh: C.wh[1] < 1 ? [C.wh[0] * 0.5, C.wh[1] * 10] : g(C.wh, 0.3, 20), ram: more(C.ram, 2048), stor: more(C.stor, 65536) }; }
export const yearOf = (s: { hour: number }) => Math.floor(s.hour / 24 / 365);
export function partChoices(s: GameState, kind: Kind): ComponentDesign[] {
  const y = yearOf(s); return [...[0, 1, 2].map(t => getPart(s, `sup:${kind}:${t}:${y}`)!), ...s.components.filter(c => c.kind === kind && c.status === 'ready')];
}

export interface CompStats { score: number; cost: number; power: number; complexity: number; reliability: number; x: Record<string, number>; notes: string[] }
const N = (v: Param | undefined) => Number(v) || 0;
/** Kosten von Display, Akku, RAM und Flash sind Raten; die Menge legt erst das Produkt fest. */
export function evalComponent(kind: Kind, p: Params, supplier = false): CompStats {
  const x: Record<string, number> = {}; const notes: string[] = []; let score = 0, cost = 0, power = 0, complexity = 1, rel = 1;
  const idx = (o: Record<string, number>, k: Param | undefined) => o[String(k)] ?? 0;
  switch (kind) {
    case 'chip': {
      const n = N(p.node) || 7, ag = 1 + 0.13 * (N(p.arch) - 1), c = N(p.cpu), g = N(p.gpu), t = N(p.npu), f = N(p.clock);
      x.cpu = Math.pow(c, 0.62) * f * ag * 6.1 * Math.pow(3 / n, 0.08); x.gpu = g ? Math.pow(g, 0.85) * Math.sqrt(f) * ag * 9.6 : 0; x.npu = t; const bo = N(p.boost) || 1; x.cpu *= bo; x.gpu *= bo;
      x.area = (c * 2.6 + g * 4.5 + t * 0.35 + 25) * Math.pow(n / 3, 1.1) * (1 + 0.04 * (N(p.arch) - 1)); if (N(p.die)) x.area = N(p.die);
      x.yield = Math.exp(-x.area * (n <= 2 ? 0.0024 : 0.0015));
      power = (c * 0.055 * Math.pow(f, 2.4) + g * 0.28 * Math.pow(f / 3.5, 1.5) + t * 0.025) * Math.pow(n / 3, 0.7);
      cost = x.area * idx({ 7: 0.1, 5: 0.17, 4: 0.2, 3: 0.28, 2: 0.4, 1.4: 0.55, 1: 0.8, 0.7: 1, 0.5: 1.2, 0.2: 1.6 }, p.node) / x.yield + 6;
      score = 0.55 * x.cpu + 0.45 * x.gpu; complexity = 0.6 + x.area / 110 + (7 - n) * 0.12 + 0.2 * N(p.arch); rel = clamp(1.06 - Math.max(0, f - 3.8) * 0.06, 0.8, 1.06);
      if (x.yield < 0.75) notes.push(`Nur ${Math.round(x.yield * 100)} % der Chips funktionieren. Ein kleinerer Chip wäre günstiger.`);
      if (f > 4.2) notes.push('Hoher Takt: Stromverbrauch und Wärme steigen überproportional.'); break;
    }
    case 'display': {
      const b = idx({ lcd: 58, oled: 74, ltpo: 84, tandem: 96, micro: 122, holo: 165 }, p.tech); x.base = b;
      x.q = b * Math.pow(N(p.hz) / 120, 0.13) * Math.pow(N(p.nits) / 1600, 0.12) * (p.hdr ? 1.04 : 1); x.ppi = N(p.ppi); score = x.q;
      cost = idx({ lcd: 0.34, oled: 0.78, ltpo: 1.02, tandem: 1.5, micro: 3.1, holo: 6 }, p.tech) * Math.pow(N(p.ppi) / 420, 0.35) * (1 + (N(p.hz) - 60) / 600) * (1 + N(p.nits) / 16000);
      power = idx({ lcd: 0.013, oled: 0.0105, ltpo: 0.0078, tandem: 0.0066, micro: 0.0045, holo: 0.012 }, p.tech) * Math.pow(N(p.nits) / 1600, 0.25) * Math.pow(N(p.hz) / 120, p.tech === 'ltpo' || p.tech === 'tandem' ? 0.1 : 0.35);
      complexity = 0.5 + b / 90; rel = p.tech === 'oled' ? 0.97 : 1.02; break;
    }
    case 'camera': {
      const l = N(p.lenses), se = N(p.sensor), v = idx({ 1080: 0.93, '4k': 1, '8k': 1.05 }, p.video);
      score = 92 * Math.pow(se / 0.8, 0.42) * Math.pow(N(p.mp) / 50, 0.09) * (1 + 0.06 * (l - 3)) * Math.pow(N(p.zoom) / 4, 0.07) * v * Math.pow(N(p.fps) / 60, 0.03) * (1 + 0.055 * (N(p.isp) - 1)) * (p.night ? 1.05 : 1) * (p.macro ? 1.02 : 1);
      cost = 3 + Math.pow(se, 1.6) * 24 + l * 4.5 + (N(p.zoom) - 1) * 1.6 + N(p.mp) * 0.03 + N(p.isp) * 1.2 + (p.video === '8k' ? 5 : p.video === '4k' ? 1.5 : 0);
      power = 0.5 + l * 0.2; x.lenses = l; x.sensor = se; x.vol = l * 0.9 + se * 3 + (N(p.zoom) > 3 ? 1.2 : 0); complexity = 0.5 + l * 0.16 + se * 0.5 + N(p.isp) * 0.08; if (se > 1.05) notes.push('Der große Sensor braucht einen dicken Kamerahügel.'); break;
    }
    case 'battery': {
      x.density = idx({ li: 0.7, sic: 0.82, solid: 1.1 }, p.chem); cost = idx({ li: 0.32, sic: 0.44, solid: 0.85 }, p.chem) * (1 + N(p.cycles) / 6000); x.fixed = 0.8 + N(p.charge) * 0.05 + N(p.wireless) * 0.18;
      x.charge = N(p.charge); x.wireless = N(p.wireless); x.cycles = N(p.cycles); score = 60 + Math.sqrt(N(p.charge)) * 3 + N(p.wireless) * 0.4 + (x.density - 0.7) * 60; complexity = 0.6 + x.density * 0.4 + N(p.charge) / 300; rel = clamp(1.04 - Math.max(0, N(p.charge) - (p.chem === 'solid' ? 200 : 90)) / 500, 0.82, 1.04);
      if (rel < 0.98) notes.push('Sehr hohe Ladeleistung lässt den Akku schneller altern.'); break;
    }
    case 'memory': x.speed = idx({ l5: 1, l5x: 1.1, l6: 1.25, hbm: 1.5 }, p.type); cost = idx({ l5: 1.7, l5x: 2.1, l6: 2.9, hbm: 6 }, p.type); score = x.speed * 70; complexity = x.speed; break;
    case 'storage': x.speed = idx({ u3: 1, u4: 1.12, n5: 1.28, n6: 1.45 }, p.type); cost = idx({ u3: 0.042, u4: 0.055, n5: 0.07, n6: 0.09 }, p.type); x.sec = p.enc ? 1 : 0; score = x.speed * 70 + x.sec * 5; complexity = x.speed; break;
    case 'cooling': x.cap = idx({ graphite: 0.15, pipe: 0.35, vapor: 0.75, fan: 1.7, liquid: 1.6 }, p.type) * (0.6 + 0.2 * N(p.size)); x.fan = p.type === 'fan' ? 1 : 0; x.vol = N(p.size) * idx({ graphite: 0.2, pipe: 0.7, vapor: 0.6, fan: 9, liquid: 1.1 }, p.type); cost = N(p.size) * idx({ graphite: 0.4, pipe: 1, vapor: 2, fan: 2.4, liquid: 5 }, p.type); score = x.cap * 60; complexity = 0.5 + cost / 12; break;
    case 'speaker': x.watt = N(p.watt); x.drivers = N(p.drivers); score = 60 * Math.pow(N(p.drivers) / 2, 0.18) * (1 + 0.14 * (N(p.tuning) - 2)) * (p.spatial ? 1.12 : 1); cost = 1 + N(p.drivers) * 1.1 + N(p.watt) * 0.22 + N(p.tuning) * 1.3 + (p.spatial ? 3 : 0); complexity = 0.5 + N(p.drivers) * 0.08 + N(p.tuning) * 0.1; break;
    case 'mic': x.anc = N(p.anc); score = 45 + N(p.count) * 5 + N(p.anc) * 8; cost = 0.6 + N(p.count) * 0.7 + N(p.anc) * 1.8; power = N(p.anc) * 0.012; complexity = 0.5 + N(p.anc) * 0.15; break;
    case 'radio': score = idx({ none: 34, '4g': 44, '5g': 58, '5ga': 72, '6g': 100 }, p.cell) + idx({ 0: 0, 6: 14, 7: 20, 8: 28 }, p.wifi) + (p.uwb ? 6 : 0) + (p.sat ? 9 : 0); x.cell = p.cell === 'none' ? 0 : 1; cost = idx({ none: 1, '4g': 7, '5g': 15, '5ga': 22, '6g': 40 }, p.cell) + idx({ 0: 0, 6: 3, 7: 5, 8: 8 }, p.wifi) + (p.uwb ? 2.5 : 0) + (p.sat ? 6 : 0); power = idx({ none: 0.02, '4g': 0.07, '5g': 0.11, '5ga': 0.1, '6g': 0.13 }, p.cell); complexity = 0.5 + score / 100; break;
    case 'sensors': { const c: Record<string, number> = { finger: 2, face: 7, lidar: 6, eye: 8 }; const v: Record<string, number> = { finger: 4, face: 7, lidar: 4, eye: 9 }; for (const k of SENSE_KEYS) { c[k] = SENSES[k]!.cost; v[k] = SENSES[k]!.score; } cost = 0.5; for (const k in c) if (p[k]) { cost += c[k]!; score += v[k]!; } x.health = Math.min(7, SENSE_KEYS.reduce((a, k) => a + (p[k] ? SENSES[k]!.score / 8 : 0), 0)); x.load = healthLoad(p); if (x.health) { score += (healthAcc(p) - 84) * 0.8; cost += (N(p.leds) || 4) * 0.12 + (N(p.acc) || 2) * 0.6; } complexity = 0.4 + cost / 16; break; }
    case 'ports': x.port = p.usb === 'none' ? 0 : 1; score = idx({ none: 0, 2: 6, 3: 13, 4: 20, tb: 27 }, p.usb) + Math.min(N(p.count), 6) * 2 + (p.jack ? 3 : 0) + (p.mag ? 4 : 0); cost = idx({ none: 0, 2: 0.5, 3: 1, 4: 2.2, tb: 4 }, p.usb) * Math.max(1, N(p.count) * 0.7) + (p.jack ? 0.6 : 0) + (p.mag ? 2 : 0) + 0.3; x.count = N(p.count); complexity = 0.5 + cost / 14; break;
    case 'controls': score = 8 + N(p.haptic) * 6 + (p.crown ? 6 : 0) + (p.action ? 5 : 0) + Math.min(4, N(p.buttons)) * 1.5; cost = 0.5 + N(p.buttons) * 0.35 + N(p.haptic) * 1.1 + (p.crown ? 2 : 0) + (p.action ? 0.8 : 0); complexity = 0.5 + cost / 12; break;
  }
  if (supplier) { cost *= 1.28; x.fixed = (x.fixed ?? 0) * 1.28; }
  return { score, cost, power, complexity, reliability: rel, x, notes };
}
const statCache = new WeakMap<ComponentDesign, { k: string; v: CompStats }>();
export function partStats(c: ComponentDesign): CompStats {
  const k = c.origin === 'supplier' ? 's' : JSON.stringify(c.params); const h = statCache.get(c); if (h && h.k === k) return h.v;
  const v = evalComponent(c.kind, c.params, c.origin === 'supplier'); statCache.set(c, { k, v }); return v;
}
export function componentWork(kind: Kind, p: Params): number { return Math.round(28 + Math.pow(evalComponent(kind, p).complexity, 1.6) * (kind === 'chip' ? 70 : 34)); }

/* ---------- Software eines Produkts ---------- */
export const MEM: Record<string, { name: string; k: number; text: string }> = { lean: { name: 'Sparsam', k: 0.75, text: 'Schließt Apps im Hintergrund früher. Schont Akku und Speicher.' }, norm: { name: 'Ausgewogen', k: 1, text: 'Guter Mittelweg für die meisten Geräte.' }, fast: { name: 'Schnell', k: 1.3, text: 'Hält mehr bereit. Apps öffnen sofort, braucht mehr Speicher.' } };
/** Dauerhaft belegter Arbeitsspeicher in GB. */
export const osRam = (platform: string, features: string[], mem = 'norm'): number => ((PLATFORMS[platform]?.ram ?? 0) + features.reduce((a, f) => a + (FEATURE[f]?.ram ?? 0), 0)) * (MEM[mem]?.k ?? 1);
export const memText = (gb: number): string => gb < 0.995 ? `${Math.round(gb * 1000 / 5) * 5} MB` : `${gb.toFixed(1).replace('.', ',')} GB`;
export function osInfo(s: GameState, spec: ProductSpec): { name: string; score: number; ai: number; ram: number; drain: number; bugs: number; own: boolean; fee: number; wrong: boolean } {
  const ref = CATS[spec.cat]; const pf = ref.platform;
  const eco = Object.values(s.services).reduce((a, b) => a + b, 0) * 1.6 + Math.min(14, Math.log10(1 + s.thirdApps + s.apps.filter(a => a.status === 'live').length * 40) * 3.2);
  if (pf === 'none') return { name: 'Keine Software', score: 60, ai: 0, ram: 0, drain: 0, bugs: 0, own: false, fee: 0, wrong: false };
  const os = s.os.find(o => o.id === spec.osId), v = os?.versions.find(x => x.id === os.live);
  if (!os || !v) return { name: 'OpenCore (lizenziert)', score: 56 + eco * 0.4, ai: 6, ram: PLATFORMS[pf]!.ram, drain: 2, bugs: 6, own: false, fee: ref.ref.price * 0.014, wrong: !!spec.osId };
  let score = 46, ai = 0, drain = 0; const mem = os.design.mem ?? 'norm', ram = osRam(pf, v.features, mem); if (mem === 'fast') { score += 2; drain += 0.8; } else if (mem === 'lean') { score -= 1; drain -= 0.8; }
  for (const f of v.features) { const d = FEATURE[f]; if (d) { score += d.score; ai += d.ai; drain += d.drain; } }
  const d = os.design; score += clamp(3 - Math.abs(d.font - 1) * 6 - Math.max(0, d.glass - 0.8) * 5, -3, 3) + Math.min(3, d.widgets.length); if (d.anim === 'fluid') drain += 0.8;
  score += eco - v.bugs * 0.55;
  return { name: `${os.name} ${v.ver}`, score: Math.max(12, score), ai, ram, drain, bugs: v.bugs, own: true, fee: 0, wrong: os.platform !== pf };
}

/* ---------- Innenaufbau ---------- */
const BASE_LAYOUT: Record<string, Partial<Record<Kind, XY>>> = {
  slab: { chip: { x: 0.68, y: 0.3 }, cooling: { x: 0.68, y: 0.3 }, memory: { x: 0.68, y: 0.41 }, storage: { x: 0.86, y: 0.38 }, camera: { x: 0.24, y: 0.14 }, battery: { x: 0.4, y: 0.62 }, radio: { x: 0.86, y: 0.08 }, speaker: { x: 0.26, y: 0.94 }, mic: { x: 0.7, y: 0.95 }, ports: { x: 0.5, y: 0.97 }, sensors: { x: 0.55, y: 0.06 }, controls: { x: 0.96, y: 0.5 } },
  wide: { chip: { x: 0.42, y: 0.24 }, cooling: { x: 0.42, y: 0.24 }, memory: { x: 0.56, y: 0.24 }, storage: { x: 0.68, y: 0.24 }, camera: { x: 0.5, y: 0.03 }, battery: { x: 0.5, y: 0.72 }, radio: { x: 0.92, y: 0.1 }, speaker: { x: 0.07, y: 0.6 }, mic: { x: 0.5, y: 0.05 }, ports: { x: 0.03, y: 0.25 }, sensors: { x: 0.86, y: 0.35 }, controls: { x: 0.95, y: 0.4 } },
};
export function autoLayout(cat: Cat): Partial<Record<Kind, XY>> { return structuredClone(isLand(cat) || cat === 'headset' ? BASE_LAYOUT.wide! : BASE_LAYOUT.slab!); }
/** Grundfläche der Bauteile in mm (Breite, Höhe) – Editor und 3D-Modell nutzen dieselben Maße. */
export function partBox(s: GameState, sp: ProductSpec, k: Kind): [number, number] {
  const m = Math.min(sp.w, sp.h), pt = getPart(s, sp.parts[k]); const st = pt ? partStats(pt) : null;
  switch (k) {
    case 'chip': { const a = Math.sqrt(st?.x.area ?? 80) * 1.35; return [a, a]; } case 'cooling': return [m * 0.16 + (st?.x.vol ?? 1) * 1.5, m * 0.14 + (st?.x.vol ?? 1) * 1.5];
    case 'battery': { const d = Math.max(2, Math.min(sp.d - 4.2, 9)); const area = sp.wh / (st?.x.density ?? 0.7) * 1000 / d; const w = Math.min(sp.w * 0.72, Math.sqrt(area * (sp.w / sp.h) * 1.1)); return [w, Math.min(area / w, sp.h * 0.74)]; }
    case 'camera': { const l = st?.x.lenses ?? 1; const q = 7 + (st?.x.sensor ?? 0.4) * 8; return [q * Math.min(2, l) * 1.05, q * Math.ceil(l / 2) * 1.05]; }
    case 'memory': return [12, 10]; case 'storage': return [11, 13]; case 'speaker': return [m * 0.2, m * 0.11]; case 'mic': return [4, 3]; case 'radio': return [m * 0.16, m * 0.1]; case 'sensors': return [m * 0.13, 4]; case 'ports': return [9, 7]; case 'controls': return [3, 16]; default: return [10, 10];
  }
}

export interface Issue { level: 'error' | 'warn'; text: string }
export interface Evaluation {
  scores: Scores; overall: number; bom: { label: string; cost: number }[]; material: number; assembly: number; unit: number; weight: number; temp: number; throttle: number; peakW: number; life: number; drain: number;
  defect: number; complexity: number; work: number; issues: Issue[]; bench: { single: number; multi: number; gpu: number; ai: number; sustained: number }; volume: { used: number; avail: number }; res: string; body: number; repair: number; lifeYears: number; os: ReturnType<typeof osInfo>;
}
const DISP_DUTY: Partial<Record<Cat, number>> = { phone: 0.5, tablet: 0.6, laptop: 0.6, desktop: 1, monitor: 1, watch: 0.08, headset: 1, fold: 0.5, console: 1, tv: 1, cam: 0.6, reader: 0.03 };
const BASE_W: Record<Cat, number> = { phone: 0.12, tablet: 0.25, laptop: 0.9, desktop: 6, mini: 1.5, studio: 6, watch: 0.012, headset: 0.6, headphones: 0.035, speaker: 0.15, accessory: 0.02, server: 0, holo: 2, monitor: 5, tower: 0, tracker: 0.4, ring: 0.0006, fold: 0.15, glasses: 0.02, console: 0.6, tv: 14, drone: 62, robot: 38, cam: 0.9, reader: 0.004, pad: 0.05, keys: 0.008, mouse: 0.008, pen: 0.012, home: 0.4 };
const AUDIO_W: Record<Cat, number> = { phone: 3, tablet: 8, laptop: 10, desktop: 20, mini: 3, studio: 6, watch: 0.7, headset: 5, headphones: 4, speaker: 24, accessory: 1, server: 1, holo: 12, monitor: 24, tower: 4, tracker: 1, ring: 1, fold: 4, glasses: 0.6, console: 6, tv: 40, drone: 1, robot: 14, cam: 0.5, reader: 1, pad: 0.6, keys: 0.5, mouse: 0.5, pen: 0.1, home: 3 };
const AUDIO_VOL: Partial<Record<Cat, number>> = { speaker: 14, desktop: 5, monitor: 5, holo: 3, laptop: 1.5, tv: 9 };
const DISP_SCALE: Partial<Record<Cat, number>> = { headset: 5.5, watch: 1.4 };

export function screenSize(sp: ProductSpec): { w: number; h: number; area: number } {
  const land = isLand(sp.cat) || sp.cat === 'headset'; const a = Math.atan(sp.ratio); const L = sp.diag * 25.4 * Math.sin(a), S = sp.diag * 25.4 * Math.cos(a);
  const n = sp.cat === 'headset' ? 2 : 1; return { w: land ? L : S, h: land ? S : L, area: L * S * n / 100 };
}

/** Bauteile, die mehrfach in ein Gerät passen, solange Platz ist */
export const MORE: Partial<Record<Kind, string>> = { battery: 'Akkus', chip: 'Chips', cooling: 'Kühlungen', memory: 'Arbeitsspeicher', storage: 'Speicher', speaker: 'Lautsprecher' };
/** Wie oft ein Bauteil eingebaut ist */
export const countOf = (sp: ProductSpec, k: Kind): number => sp.parts[k] && MORE[k] && !(k === 'chip' && hasBays(sp.cat)) ? 1 + clamp(Math.round(sp.more?.[k] ?? 0), 0, 49) : 1;
/** Freier Platz und wie viele weitere Teile je Art noch hineinpassen */
export function roomOf(s: GameState, sp: ProductSpec): { used: number; avail: number; fits: Partial<Record<Kind, number>>; maxWh: number } {
  const C = CATS[sp.cat], { used, avail } = evaluate(s, sp).volume, free = avail - used, fits: Partial<Record<Kind, number>> = {}, bat = getPart(s, sp.parts.battery), n = countOf(sp, 'battery');
  for (const k of Object.keys(MORE) as Kind[]) if (sp.parts[k] && (C.req.includes(k) || C.opt.includes(k)) && !(k === 'chip' && hasBays(sp.cat)) && !(k === 'battery' && !(sp.wh > 0))) { const c = countOf(sp, k), per = evaluate(s, { ...sp, more: { ...sp.more, [k]: c } }).volume.used - used; fits[k] = Math.max(0, Math.min(50 - c, per > 0 ? Math.floor(free / per + 1e-6) : 0)); }
  return { used, avail, fits, maxWh: bat ? Math.max(0, sp.wh + free * partStats(bat).x.density! / n) : 0 };
}
export const roomLeft = (s: GameState, sp: ProductSpec): number => { const v = evaluate(s, sp).volume; return v.avail - v.used + 1e-6; };
export const HEFT: [number, number] = [0.7, 1.6];
export const heftOf = (sp: ProductSpec): number => clamp(sp.heft ?? 1, HEFT[0], HEFT[1]);
/** Gewicht in Gramm bei normaler Bauweise und der einstellbare Bereich */
export function gramsOf(s: GameState, sp: ProductSpec): { base: number; min: number; max: number } { const base = evaluate(s, { ...sp, heft: 1 }).weight; return { base, min: base * HEFT[0], max: base * HEFT[1] }; }
/** Sagt im Klartext, warum etwas nicht in eine realistische Größe passt. before: Stand vor der Änderung. */
export function tooBig(s: GameState, sp: ProductSpec, before: ProductSpec): string {
  if (s.wild) return ''; const L = limits(s, sp.cat), n = (v: number) => Math.round(v).toLocaleString('de-DE'), over = (['w', 'h', 'd'] as const).filter(k => sp[k] > L[k][1]! + 0.05 && sp[k] > before[k] + 0.05), v = evaluate(s, sp).volume, v0 = evaluate(s, before).volume, full = v.used > v.avail + 1e-6 && v.used - v.avail > v0.used - v0.avail + 1e-6; if (!over.length && !full) return '';
  const side = getPart(s, sp.parts.chip), big = side && !hasBays(sp.cat) ? Math.sqrt(partStats(side).x.area ?? 0) + 4 : 0; return `${big > L.w[1]! || (sp.cat !== 'holo' && big > L.h[1]!) ? `Der Chip ist mit ${n(big - 4)} mm zu groß für dieses Gerät` : 'Das passt nicht mehr hinein'}. ${CATS[sp.cat].name}: höchstens ${n(L.w[1]!)} × ${n(L.h[1]!)} × ${n(L.d[1]!)} mm. Nimm weniger oder kleinere Teile.`;
}
/** Das Gehäuse wächst von selbst, bis Display und alle Bauteile hineinpassen. */
/** Baut so viel Kühlung ein, bis der Chip nicht mehr drosselt. Das Gehäuse wächst dabei mit. */
export function coolDown(s: GameState, sp: ProductSpec): Partial<ProductSpec> | null {
  if (![...CATS[sp.cat].req, ...CATS[sp.cat].opt].includes('cooling')) return null; let best: Partial<ProductSpec> | null = null, low = evaluate(s, sp).temp;
  const ids = [...new Set([sp.parts.cooling, ...partChoices(s, 'cooling').map(c => c.id)])].filter((x): x is string => !!x);
  for (const n of [1, 2, 3, 4, 6, 8, 12, 18, 26, 36, 50]) for (const id of ids) { const x: Partial<ProductSpec> = { parts: { ...sp.parts, cooling: id }, more: { ...sp.more, cooling: Math.max(n, id === sp.parts.cooling ? 1 + (sp.more?.cooling ?? 0) : 1) - 1 } }, all = { ...sp, ...x }; Object.assign(x, growCase(s, all)); if (tooBig(s, { ...all, ...x }, sp)) continue; const t = evaluate(s, { ...all, ...x }).temp; if (t < low - 0.2) { low = t; best = x; } if (t <= 47) return x; }
  return best;
}
export function growCase(s: GameState, sp: ProductSpec, patch: Partial<ProductSpec> = {}): Partial<ProductSpec> {
  const C = CATS[sp.cat], L = limits(s, sp.cat), o: Partial<ProductSpec> = {}, q = { ...sp }, up = (x: Partial<ProductSpec>) => { Object.assign(o, x); Object.assign(q, x); }, ceil = (v: number) => Math.ceil(v * 10 - 1e-6) / 10;
  if (C.diag && sp.cat !== 'headset') {
    if (q.wrap && !q.outline) { /* Randlos: Display und Gehäuse sind gleich groß */ if (patch.diag !== undefined && patch.w === undefined && patch.h === undefined) { const z = screenSize(q); up({ w: +z.w.toFixed(1), h: +z.h.toFixed(1) }); } const land = isLand(sp.cat); up({ diag: +(Math.hypot(q.w, q.h) / 25.4).toFixed(3), ratio: +(land ? q.w / q.h : q.h / q.w).toFixed(5) }); }
    else { const z = screenSize(q); if (z.w + 1 > q.w + 0.05) up({ w: ceil(z.w + 1) }); if (z.h + 1 > q.h + 0.05) up({ h: ceil(z.h + 1) }); }
  }
  /* Beim Ring bleibt die Ringgröße fest, nur das Band wird dicker oder breiter */ const ring = sp.cat === 'ring', hug = () => { if (ring && q.finger !== undefined) up({ w: +(q.finger + 2 * q.d).toFixed(2) }); }; if (ring && patch.w !== undefined && patch.finger === undefined) up({ finger: +Math.max(6, patch.w - 2 * q.d).toFixed(2) }); hug();
  if (q.wh > 0 && !q.parts.battery) up({ wh: 0 }); if (getPart(s, q.parts.cooling) && partStats(getPart(s, q.parts.cooling)!).x.fan && q.d < 12) up({ d: 12 });
  /* Vorhandene Netzteile und Kühlungen ziehen mit, wenn stärkere Karten sie überfordern */ if (hasBays(sp.cat) && patch.bays) { const l = balanceBays(s, q); up({ bays: q.bays!.map((b, i) => b && (b.t === 'power' || b.t === 'cool') && l[i]?.t === b.t && l[i]!.n > b.n ? { ...b, n: l[i]!.n } : b) }); }
  /* Auch ein riesiger Chip muss flach ins Gehäuse passen */ if (!hasBays(sp.cat) && sp.cat !== 'pen' && q.parts.chip) { const c = getPart(s, q.parts.chip), side = c ? Math.sqrt(partStats(c).x.area ?? 0) + 4 : 0; if (side > q.w) up({ w: ceil(side) }); if (side > q.h && sp.cat !== 'holo') up({ h: ceil(side) }); if (side > q.d && sp.cat === 'holo') up({ d: ceil(side) }); if (q.wrap && !q.outline) up({ diag: +(Math.hypot(q.w, q.h) / 25.4).toFixed(3) }); }
  for (let i = 0; i < 24; i++) { const { used, avail } = evaluate(s, q).volume; if (used <= avail || q.d >= L.d[1]!) break; up({ d: Math.min(L.d[1]!, ceil(q.d * Math.max(1.001, used / avail))) }); hug(); }
  /* Reicht die Tiefe nicht, wachsen auch Breite und Höhe */ for (let i = 0; i < 24; i++) { const { used, avail } = evaluate(s, q).volume; if (used <= avail) break; const f = Math.min(1.5, Math.max(1.02, Math.sqrt(used / avail))); const cap = (v: number, m: number, now: number) => s.wild ? v : Math.min(v, Math.max(m, now)), nw = ring ? q.w : cap(ceil(q.w * f), L.w[1]!, q.w), nh = cap(ceil(q.h * f), L.h[1]!, q.h); if (nw === q.w && nh === q.h) break; up({ w: nw, h: nh }); if (q.wrap && !q.outline) up({ diag: +(Math.hypot(q.w, q.h) / 25.4).toFixed(3) }); }
  return o;
}
export function evaluate(s: GameState, sp: ProductSpec, testing = 2, derived = false): Evaluation {
  const num = Object.fromEntries(KIND_KEYS.map(k => [k, countOf(sp, k)])) as Record<Kind, number>; if (sp.more) sp = { ...sp, wh: sp.wh * num.battery, ram: sp.ram * num.memory, stor: sp.stor * num.storage };
  const C = CATS[sp.cat], R = C.ref, issues: Issue[] = [], bom: { label: string; cost: number }[] = [];
  const st: Partial<Record<Kind, CompStats>> = {}; let complexity = 0, relSum = 0, relN = 0, own = 0;
  for (const k of KIND_KEYS) {
    const need = C.req.includes(k), ok = need || C.opt.includes(k); const pt = ok ? getPart(s, sp.parts[k]) : null;
    if (need && !pt) issues.push({ level: 'error', text: `${KINDS[k]} fehlt.` });
    if (pt && pt.status !== 'ready') issues.push({ level: 'error', text: `${pt.name} ist noch in Entwicklung.` });
    if (pt) { st[k] = partStats(pt); complexity += st[k]!.complexity; relSum += st[k]!.reliability; relN++; if (pt.origin === 'own') own++; }
  }
  /* Mehrfach eingebaute Teile arbeiten zusammen */
  for (const k of Object.keys(MORE) as Kind[]) if (st[k] && num[k] > 1) { const a = st[k]!, n = num[k], x = { ...a.x }; for (const q of k === 'chip' ? ['cpu', 'gpu', 'npu', 'area'] : k === 'cooling' ? ['cap', 'vol'] : k === 'speaker' ? ['watt'] : []) x[q] = (x[q] ?? 0) * n; st[k] = { ...a, x, ...(k === 'chip' ? { score: a.score * Math.pow(n, 0.92), power: a.power * n, cost: a.cost * n } : k === 'cooling' || k === 'speaker' ? { cost: a.cost * n, score: a.score * (1 + Math.log2(n) * 0.05) } : {}) }; complexity += a.complexity * 0.4 * (n - 1); }
  const oneCpu = (st.chip?.x.cpu ?? 0) / num.chip;
  /* Server rechnen mit ihren Einschüben, ein Zusatzchip arbeitet neben dem Hauptchip */
  const rk = hasBays(sp.cat) ? rackOf(s, sp) : null, hs = sp.cat === 'holo' ? holoStats(sp) : null; if (rk) { st.chip = rk.stats; complexity += rk.stats.complexity; issues.push(...rackIssues(rk, sp.cat)); } if (hs) issues.push(...hs.issues);
  if (st.chip && !rk) { const c2 = sp.chip2 ? s.components.find(c => c.id === sp.chip2 && c.kind === 'chip' && c.status === 'ready') : undefined; if (c2) { const a = st.chip, b = partStats(c2), x = { ...a.x }; for (const k of ['cpu', 'gpu', 'npu', 'area']) x[k] = (x[k] ?? 0) + (b.x[k] ?? 0); st.chip = { ...a, score: a.score + b.score, cost: a.cost + b.cost, power: a.power + b.power, x }; complexity += b.complexity * 0.6; } if (!(st.chip.x.cpu! > 0)) issues.push({ level: 'error', text: `Der Chip hat keine Prozessorkerne (${chipRole(getPart(s, sp.parts.chip)!.params) === 'gpu' ? 'nur Grafik' : 'nur KI'}). Bau ihn als Zusatzchip ein oder kombiniere ihn mit einem Leistungschip.` }); }
  const scr = C.diag ? screenSize(sp) : { w: 0, h: 0, area: 0 }; const inst = (a: number, b: number) => Math.min(a, b);
  const patent = (k: string) => s.patents.reduce((a, p) => a + (p.dim === k ? p.value : 0), 0);
  const os = osInfo(s, sp); if (os.wrong) issues.push({ level: 'error', text: 'Das gewählte Betriebssystem passt nicht zu dieser Gerätekategorie oder ist noch nicht veröffentlicht.' });
  if (C.ram[0]! > 0 && os.ram > sp.ram) issues.push({ level: 'warn', text: `Das System belegt ${memText(os.ram)} Arbeitsspeicher, eingebaut sind ${sp.ram} GB. Das Gerät ruckelt.` });

  /* Kosten */
  const cost = (k: Kind, c: number, lbl?: string) => { const v = c * (s.supply[k]?.price ?? 1); bom.push({ label: lbl ?? KINDS[k], cost: v }); return v; };
  let material = 0; const surf = (sp.w * sp.h * 2 + (sp.w + sp.h) * 2 * sp.d) / 100; const mf = MATERIALS[sp.frame] ?? MATERIALS.plastic!, mb = MATERIALS[sp.back] ?? MATERIALS.plastic!;
  if (st.chip) material += cost('chip', st.chip.cost);
  if (st.display) material += cost('display', st.display.cost * Math.pow(scr.area, 0.82) * (DISP_SCALE[sp.cat] ?? 1));
  if (st.battery && sp.wh > 0) material += cost('battery', st.battery.cost * sp.wh + st.battery.x.fixed!);
  if (st.memory) material += cost('memory', st.memory.cost * sp.ram); if (st.storage) material += cost('storage', st.storage.cost * sp.stor + 1);
  for (const k of ['camera', 'cooling', 'speaker', 'mic', 'radio', 'sensors', 'ports', 'controls'] as Kind[]) if (st[k]) material += cost(k, st[k]!.cost * (k === 'cooling' ? Math.sqrt(R.cool / 8) : 1));
  const body = (mf.cost * 0.45 + mb.cost * 0.55) * Math.pow(surf / 290, 0.7) * (0.7 + sp.build * 0.12) + sp.ip * 0.35 + Math.sqrt(surf) * 0.12; bom.push({ label: 'Gehäuse', cost: body }); material += body;
  if (os.fee) { bom.push({ label: 'Systemlizenz', cost: os.fee }); material += os.fee; }
  material *= (s.tech.includes('green') ? 0.95 : 1) * (1 - Math.min(0.2, patent('cost') / 100));
  const assembly = C.assembly * (0.8 + complexity / 40) * (0.75 + sp.build * 0.1);

  /* Volumen und Maße */
  const avail = sp.w * sp.h * sp.d / 1000 * R.vol; const small = Math.min(1, avail / 54);
  const used = (st.battery ? sp.wh / st.battery.x.density! : 0) + scr.area * (sp.cat === 'laptop' ? 0.2 : 0.13) + (st.camera?.x.vol ?? 0) * small + 5 * small + (st.cooling?.x.vol ?? 0) * small * Math.sqrt(R.cool / 8) + (st.speaker ? 0.6 * small + st.speaker.x.watt! * (AUDIO_VOL[sp.cat] ?? 0.12) : 0) + (st.sensors ? 1 * small : 0) + (st.ports?.x.count ?? 0) * 0.4 * small + ((num.chip - 1) * 2.5 + (num.memory - 1) * 0.6 + (num.storage - 1) * 0.6 + (num.speaker - 1) * 0.6) * small;
  if (used > avail) issues.push({ level: 'error', text: `Zu wenig Platz: ${used.toFixed(0)} cm³ benötigt, ${avail.toFixed(0)} cm³ verfügbar. Mach das Gehäuse größer oder nimm etwas heraus.` });
  if (scr.w > sp.w + 0.1 && sp.cat !== 'headset') issues.push({ level: 'error', text: `Das Display ist ${scr.w.toFixed(0)} mm breit, das Gehäuse nur ${sp.w} mm.` });
  if (scr.h > sp.h + 0.1 && sp.cat !== 'headset') issues.push({ level: 'error', text: `Das Display ist ${scr.h.toFixed(0)} mm hoch, das Gehäuse nur ${sp.h} mm.` });
  if (st.cooling?.x.fan && sp.d < 12) issues.push({ level: 'error', text: 'Ein Lüfter braucht mindestens 12 mm Gehäusetiefe.' });
  if (sp.wh > 0 && !st.battery) issues.push({ level: 'error', text: 'Akkukapazität gewählt, aber kein Akku eingebaut.' });
  if (st.sensors && st.radio && sp.ip >= 8 && st.ports && st.ports.x.count! > 3) issues.push({ level: 'warn', text: 'Viele Anschlüsse erschweren die Abdichtung.' });

  /* Innenaufbau */
  const lay = sp.layout, dist = (a?: XY, b?: XY) => a && b ? Math.hypot((a.x - b.x) * sp.w, (a.y - b.y) * sp.h) / Math.hypot(sp.w, sp.h) : 1; let near = 1, sig = 1, coolPos = 1;
  if (C.diag) {
    const dcb = dist(lay.chip, lay.battery); if (st.battery && sp.wh > 0 && dcb < 0.2) { near = 1 + (0.2 - dcb) * 1.5; issues.push({ level: 'warn', text: 'Der Prozessor sitzt dicht am Akku: mehr Wärme, schnellere Alterung.' }); }
    if (st.cooling) { const d = dist(lay.chip, lay.cooling); coolPos = clamp(1.05 - d * 2.2, 0.2, 1); if (coolPos < 0.7) issues.push({ level: 'warn', text: 'Die Kühlung liegt nicht über dem Prozessor und wirkt schwächer.' }); }
    const r = lay.radio; if (r && st.radio) { const e = Math.min(r.x, 1 - r.x, r.y, 1 - r.y); if (e > 0.2) { sig = 0.86; issues.push({ level: 'warn', text: 'Die Antenne liegt zu weit innen. Der Empfang leidet.' }); } }
  }
  const metal = MATERIALS[sp.back]?.metal === 1 && st.battery?.x.wireless; if (metal && C.diag && sp.cat !== 'laptop') issues.push({ level: 'warn', text: 'Metallrückseite: Kabelloses Laden funktioniert nur über ein Fenster (−50 %).' });

  /* Wärme und Leistung */
  const peakW = (st.chip?.power ?? 0) + (hs?.watt ?? 0); const cap = rk ? rk.cooling : R.cool * (1 + (st.cooling?.x.cap ?? 0) * coolPos) * Math.pow(sp.w * sp.h / (C.def.w * C.def.h), 0.5) * (0.85 + 0.15 * (mb.metal + mf.metal));
  const ratio = st.chip ? peakW * near / cap : 0; const throttle = (ratio > 1 ? Math.pow(1 / ratio, 0.45) : 1) * (rk ? clamp(rk.supply / rk.watt, 0.05, 1) : 1); const temp = 27 + 14 * Math.min(1.9, ratio);
  if (temp > 47) issues.push({ level: 'warn', text: `Bis zu ${temp.toFixed(0)} °C unter Last. Der Prozessor drosselt auf ${Math.round(throttle * 100)} %.` });
  const memF = C.ram[0]! > 0 ? clamp(Math.pow(sp.ram / Math.max(1, os.ram * 6.2), 0.18), 0.55, 1.1) * Math.pow(st.memory?.x.speed ?? 1, 0.4) * Math.pow(st.storage?.x.speed ?? 1, 0.25) : 1;
  const raw = (st.chip?.score ?? R.perf * 0.6) * (0.35 + 0.65 * throttle) * memF; const f = (v: number, r: number, e: number) => 100 * Math.pow(Math.max(0.001, v / r), e);
  /* KI-Funktionen und eigene Extras */ const npu = (st.chip?.x.npu ?? 0) * (rk ? 1000 : 1), smart = aiEffect(sp, npu), mineX = ownEffect(sp); if (smart.need > npu + 0.01) issues.push({ level: 'warn', text: `Die KI-Funktionen brauchen etwa ${Math.ceil(smart.need)} TOPS, der Chip schafft ${Math.round(npu)}. Sie laufen darum langsamer. Unter „KI“ kannst du den Chip verstärken oder in der Cloud rechnen.` });
  /* Akku */
  const drain = Math.max(sp.cat === 'ring' ? 0.0004 : 0.004, ((st.chip?.power ?? 0) * R.duty + scr.area * (st.display?.power ?? 0) * (DISP_DUTY[sp.cat] ?? 0) + BASE_W[sp.cat] + gearOf(sp).reduce((a, [, g]) => a + (g.w ?? 0), 0) + smart.watt + mineX.watt + (hs ? hs.watt * 0.7 : 0) + (st.radio && sp.cat === 'phone' ? st.radio.power : 0) + (st.mic?.power ?? 0) * (sp.cat === 'headphones' ? 1.6 : 0.3) + (st.speaker && (sp.cat === 'speaker' || sp.cat === 'headphones') ? st.speaker.x.watt! * (sp.cat === 'speaker' ? 0.09 : 0.002) : 0)) * (1 + os.drain / 100) * (isHealth(sp.cat) ? 1 + (st.sensors?.x.load ?? 0) : 1));
  const life = sp.wh > 0 ? sp.wh * (0.94) / drain : 0; const chg = st.battery ? 1 + (Math.sqrt(st.battery.x.charge! / 30) - 1) * 0.12 + st.battery.x.wireless! * (metal ? 0.0025 : 0.005) + (st.battery.x.cycles! - 800) / 14000 : 1;
  const z = Object.fromEntries(DIM_KEYS.map(d => [d, 0])) as Scores;
  z.perf = f(raw, R.perf, 0.65); z.ai = 0.55 * f((st.chip?.x.npu ?? 0) + 0.5, rk ? 12000 : 45, 0.42) + 0.45 * (rk ? f(rk.ram + 1, 1500, 0.4) : Math.min(190, os.ai * 1.35)); if (hs) z.display = hs.q;
  if (st.display) z.display = st.display.x.q! * Math.pow(Math.min(1.25, st.display.x.ppi! / R.ppi), 0.35) * (1 + clamp((sp.diag - C.def.diag) / C.def.diag, -0.3, 0.4) * 0.35);
  if (st.camera) z.camera = st.camera.score * (0.96 + 0.0016 * Math.min(40, os.ai));
  z.battery = sp.cat === 'accessory' ? f(sp.wh, 18, 0.5) * chg : ['speaker', 'server', 'tower', 'holo', 'monitor', 'tracker', 'tv', 'home'].includes(sp.cat) && !sp.wh ? 62 : f(life, R.life, 0.72) * chg;
  if (st.speaker) z.audio = st.speaker.score * 1.32 * Math.pow(clamp(st.speaker.x.watt! / AUDIO_W[sp.cat], 0.15, 1.8), 0.2) * (sp.cat === 'headphones' ? 0.9 + 0.09 * (st.mic?.x.anc ?? 0) : 1 + 0.02 * (st.mic?.x.anc ?? 0)) * (sp.cat === 'speaker' ? Math.pow(avail / 1666, 0.1) : 1);
  const thin = clamp((C.def.d / sp.d - 1) * 34, -14, 15), sbr = C.diag && sp.cat !== 'headset' ? scr.w * scr.h / (sp.w * sp.h) : 0.85;
  z.design = 47 + mf.design * 0.5 + mb.design * 0.7 + thin + (sbr - 0.82) * 90 + Math.min(5, sp.colors.length) * 1.4 + sp.build * 2.6 + (st.controls ? st.controls.score * 0.15 : 2) + (sp.notch === 'none' ? 4 : sp.notch === 'hole' ? 2 : 0) + clamp(6 - Math.abs(sp.corner - C.def.corner) * 0.4, -4, 6);
  z.software = os.score * (os.ram > sp.ram && C.ram[0]! > 0 ? 0.7 : 1) + (st.storage?.x.sec ?? 0) * 2 + (st.sensors?.score ?? 0) * 0.25;
  z.build = (heftOf(sp) - 1) * 24 + 34 * (mf.strength + mb.strength) * 0.5 + sp.build * 8.5 + sp.ip * 1.7 + (relN ? relSum / relN - 1 : 0) * 80 + (st.sensors && isHealth(sp.cat) ? st.sensors.x.health! * 4 : 0);
  z.connect = (st.radio ? st.radio.score * sig : 45) + (st.ports?.score ?? 0) * 0.6 + (rk ? Math.log2(1 + rk.net / 25) * 6 : 0);
  if (st.sensors && isHealth(sp.cat)) z.connect += st.sensors.score * 0.6;
  for (const [, g] of gearOf(sp)) for (const [d, v] of Object.entries(g.up) as [Dim, number][]) z[d] *= 1 + v / 100;
  for (const up of [smart.up, mineX.up]) for (const [d, v] of Object.entries(up) as [Dim, number][]) z[d] *= 1 + v / 100;
  for (const d of DIM_KEYS) z[d] = Math.max(1, z[d] * (1 + patent(d) / 100));
  let wsum = 0, lg = 0; for (const d of DIM_KEYS) { const w = (d === 'camera' && !st.camera) || (d === 'audio' && !st.speaker) ? 0 : C.weights[d] ?? 0; if (w) { wsum += w; lg += w * Math.log(z[d]); } } const overall = Math.exp(lg / wsum);

  const dens = (mf.density * 0.4 + mb.density * 0.6); const weight = R.weight * (0.22 + 0.38 * Math.min(2, sp.w * sp.h * sp.d / (C.def.w * C.def.h * C.def.d)) + 0.16 * dens / 2.6 * Math.pow(surf / 290, 0.05) + 0.24 * (C.def.wh ? sp.wh / C.def.wh : 1)) * heftOf(sp);
  const defect = clamp(0.03 * (0.55 + complexity / 22) * (1.75 - (mf.strength + mb.strength) * 0.4) * (1 + Math.max(0, temp - 44) * 0.045) * [1.7, 1.25, 1, 0.75, 0.55][clamp(testing, 0, 4)]! * (1.35 - sp.build * 0.12) * (2 - (relN ? relSum / relN : 1)) * near * (1 - Math.min(0.4, patent('defect') / 100)), 0.003, 0.4);
  const work = Math.round(C.work * (0.5 + complexity / 24) * (0.85 + overall / 500 + own * 0.015) * [0.85, 0.93, 1, 1.18, 1.4][clamp(testing, 0, 4)]! * (derived ? 0.72 : 1));
  const px = st.display ? `${Math.round(scr.w / 25.4 * st.display.x.ppi! / 2) * 2} × ${Math.round(scr.h / 25.4 * st.display.x.ppi! / 2) * 2}` : '';
  return {
    scores: z, overall, bom: bom.sort((a, b) => b.cost - a.cost), material, assembly, unit: material + assembly, weight, temp, throttle, peakW, life, drain, defect, complexity, work, issues,
    bench: { single: Math.round((st.chip && !rk ? oneCpu / Math.pow(Math.max(1, N(getPart(s, sp.parts.chip)?.params.cpu)), 0.62) : 0) * 95), multi: Math.round((st.chip?.x.cpu ?? 0) * 92 * throttle), gpu: Math.round((st.chip?.x.gpu ?? 0) * 120 * throttle), ai: Math.round((st.chip?.x.npu ?? 0) * 88 * throttle), sustained: throttle },
    volume: { used, avail }, res: px, body: inst(1, sbr), repair: clamp(10 - complexity * 0.35 - (sp.ip > 7 ? 1 : 0) + (sp.build > 3 ? 0.5 : 0) + (sp.back === 'plastic' ? 1 : 0), 1, 10), lifeYears: clamp(2 + (st.battery ? st.battery.x.cycles! / 400 : 3) + (0.05 - defect) * 20, 1.2, 12), os,
  };
}

/** Bewertungen sind teuer genug, um sie je Produkt zwischenzuspeichern. */
const evCache = new WeakMap<Product, { k: string; v: Evaluation }>();
export function evalProduct(s: GameState, p: Product): Evaluation {
  const os = s.os.find(o => o.id === p.spec.osId), v = os?.versions.find(x => x.id === os.live); const day = Math.floor(s.hour / 24);
  const k = `${s.id}|${p.status === 'draft' || (s.money ?? 2) < 2 ? JSON.stringify(p.spec, (k, v) => k === 'art' || k === 'outline' ? undefined : v) + p.testing : ''}|${day >> 2}|${v?.id}|${v?.bugs.toFixed(0)}|${s.patents.length}|${s.tech.length}|${(s.money ?? 2) < 2 ? s.nextId : ''}|${p.status}|${p.testing}`;
  const h = evCache.get(p); if (h && h.k === k) return h.v; const e = evaluate(s, p.spec, p.testing, !!p.parent); evCache.set(p, { k, v: e }); return e;
}

export function defaultSpec(s: GameState, cat: Cat, tier = 'Standard'): ProductSpec {
  const C = CATS[cat], D = C.def, y = yearOf(s); const t = ({ Mini: -1, Standard: 0, Plus: 0, Pro: 1, Ultra: 1 } as Record<string, number>)[tier] ?? 0; const scale = ({ Mini: 0.93, Plus: 1.07, Ultra: 1.09 } as Record<string, number>)[tier] ?? 1;
  const parts: Partial<Record<Kind, string>> = {}; for (const k of KIND_KEYS) { const b = D.tiers[k]; if (b !== undefined) parts[k] = `sup:${k}:${clamp(b + t, 0, 2)}:${y}`; }
  const up = (a: number[], v: number) => { const i = a.indexOf(v); return a[clamp(i + t, 0, a.length - 1)] ?? v; };
  return { cat, tier, parts, diag: +(D.diag * scale).toFixed(1), ratio: C.ratio ?? 1, wh: +(D.wh * Math.pow(scale, 2.2)).toFixed(1), ram: up(C.ram, D.ram), stor: up(C.stor, D.stor), storOptions: C.stor.filter(v => v >= up(C.stor, D.stor)).slice(0, 3),
    w: Math.round(clamp(D.w * scale, C.w[0], C.w[1])), h: Math.round(clamp(D.h * scale, C.h[0], C.h[1])), d: D.d, corner: D.corner, edge: D.edge, frame: ['headphones', 'accessory', 'glasses', 'console', 'drone', 'robot', 'pad', 'mouse', 'pen', 'home', 'reader'].includes(cat) ? 'plastic' : 'aluminium', back: cat === 'phone' || cat === 'fold' ? 'glass' : cat === 'speaker' || cat === 'headset' ? 'fabric' : ['headphones', 'accessory', 'glasses', 'console', 'drone', 'robot', 'pad', 'mouse', 'pen', 'home', 'reader'].includes(cat) ? 'plastic' : 'aluminium',
    colors: ['Graphit', 'Silber'], cam: { x: 0.24, y: 0.14, style: 'square' }, notch: 'hole', portSide: 'bottom', ...(cat === 'ring' ? { finger: 17.19, w: 22.39 } : cat === 'server' ? { bays: starterBays() } : cat === 'tower' ? { bays: towerBays(), grill: 'dots' as const, grips: true } : cat === 'holo' ? { holo: defHolo() } : cat === 'monitor' ? { stand: 'foot' as const } : cat === 'tv' ? { stand: 'foot' as const, lift: 70 } : cat === 'fold' ? { angle: 150 } : cat === 'home' ? { form: 'lamp' } : {}), layout: autoLayout(cat), build: 2 + Math.max(0, t), ip: ['phone', 'watch', 'fold', 'cam'].includes(cat) ? 5 : 0, osId: s.os.find(o => o.platform === C.platform && o.live)?.id ?? '' };
}

import type { Bay, BayType, Cat, ComponentDesign, GameState, Holo, Params, ProductSpec } from './types.ts';
import { evalComponent, partStats, type CompStats } from './engineering.ts';

/** Was in einen Server-Einschub passt. n ist die Menge in der genannten Einheit. */
export const BAYS: Record<BayType, { name: string; short: string; text: string; unit: string; min: number; max: number; def: number; step: number; color: string; chip?: Params }> = {
  gpu: { name: 'Grafikkarte', short: 'GPU', text: 'Rechnet Bilder, 3D und KI. Das Herz jedes KI-Rechners.', unit: 'Chips', min: 1, max: 8, def: 4, step: 1, color: '#49a0ff', chip: { node: '3', arch: 4, cpu: 0, gpu: 128, npu: 300, clock: 2.2 } },
  cpu: { name: 'Prozessorkarte', short: 'CPU', text: 'Steuert das Gerät und verteilt die Aufgaben. Mindestens eine ist nötig.', unit: 'Chips', min: 1, max: 8, def: 2, step: 1, color: '#ff7a45', chip: { node: '3', arch: 4, cpu: 96, gpu: 0, npu: 0, clock: 3.2 } },
  npu: { name: 'KI-Karte', short: 'KI', text: 'Nur für neuronale Netze gebaut, sehr sparsam.', unit: 'Chips', min: 1, max: 8, def: 4, step: 1, color: '#a77bff', chip: { node: '3', arch: 4, cpu: 0, gpu: 0, npu: 2000, clock: 1.6 } },
  ram: { name: 'Arbeitsspeicher', short: 'RAM', text: 'Bestimmt, wie große KI-Modelle hineinpassen.', unit: 'GB', min: 64, max: 8192, def: 1024, step: 64, color: '#49d18a' },
  ssd: { name: 'Speicherplatten', short: 'SSD', text: 'Platz für Daten, Modelle und Sicherungen.', unit: 'TB', min: 1, max: 1024, def: 60, step: 1, color: '#e8c14a' },
  net: { name: 'Netzwerk', short: 'Netz', text: 'Verbindet den Server mit Geräten und anderen Servern.', unit: 'Gbit/s', min: 10, max: 1600, def: 400, step: 10, color: '#4fd6d6' },
  power: { name: 'Netzteil', short: 'Strom', text: 'Versorgt alles mit Strom. Zwei teilen sich die Last.', unit: 'W', min: 200, max: 1000000, def: 1200, step: 100, color: '#f0f0ec' },
  cool: { name: 'Kühlung', short: 'Kühler', text: 'Lüfter und Wasserkreislauf, damit die Leistung hält.', unit: 'W', min: 200, max: 1000000, def: 1200, step: 100, color: '#6fc3ff' },
};
export const BAY_KEYS = Object.keys(BAYS) as BayType[];
export const isChipBay = (t: BayType) => !!BAYS[t].chip;
export const bay = (t: BayType, n = BAYS[t].def, id?: string): Bay => ({ t, n, ...(id ? { id } : {}) });
/** Geräte, deren Technik in Einschüben steckt */
export const hasBays = (c: Cat) => c === 'server' || c === 'tower';
/** Profi-Computer: ein starker Prozessor, zwei Grafikkarten und viel Speicher */
export const towerBays = (): (Bay | null)[] => [bay('cpu', 1), bay('gpu', 2), bay('gpu', 2), bay('npu', 1), bay('ram', 512), bay('ssd', 16), bay('power', 1200), bay('cool', 1200)];
export const starterBays = (): (Bay | null)[] => [bay('cpu'), bay('gpu'), bay('gpu'), bay('gpu'), bay('gpu'), bay('npu'), bay('ram'), bay('ram'), bay('ssd'), bay('net'), bay('power'), bay('cool')];
/** Wofür ein Chip gebaut ist: nur Grafik, nur Leistung, nur KI oder alles zusammen. */
export function chipRole(p: Params): 'gpu' | 'cpu' | 'npu' | 'all' { const c = Number(p.cpu) > 0, g = Number(p.gpu) > 0, n = Number(p.npu) > 0; return c && !g && !n ? 'cpu' : g && !c ? 'gpu' : n && !c && !g ? 'npu' : 'all'; }
export const ROLE_NAMES = { all: 'Alles in einem', gpu: 'Nur Grafik', cpu: 'Nur Leistung', npu: 'Nur KI' } as const;
const chipOf = (s: GameState, id?: string): ComponentDesign | undefined => id ? s.components.find(c => c.id === id && c.kind === 'chip' && c.status === 'ready') : undefined;
const stdStats = new Map<BayType, CompStats>();
export function bayChip(s: GameState, b: Bay): { name: string; stats: CompStats; params: Params } | null { const std = BAYS[b.t].chip; if (!std) return null; const c = chipOf(s, b.id); if (c) return { name: c.name, stats: partStats(c), params: c.params }; let st = stdStats.get(b.t); if (!st) stdStats.set(b.t, st = evalComponent('chip', std)); return { name: 'Standardchip', stats: st, params: std }; }
export interface Rack { stats: CompStats; cpu: number; gpu: number; npu: number; ram: number; ssd: number; net: number; watt: number; supply: number; cooling: number; used: number; free: number; model: number }
/** Rechnet alle Einschübe zusammen. */
export function rackOf(s: GameState, sp: ProductSpec): Rack {
  const r: Rack = { stats: { score: 0, cost: 0, power: 0, complexity: 1, reliability: 1, x: { cpu: 0, gpu: 0, npu: 0, area: 0 }, notes: [] }, cpu: 0, gpu: 0, npu: 0, ram: 0, ssd: 0, net: 0, watt: 40, supply: 0, cooling: 150, used: 0, free: 0, model: 0 }, x = r.stats.x;
  for (const b of sp.bays ?? []) { if (!b) { r.free++; continue; } r.used++; const c = bayChip(s, b); if (c) { for (const k of ['cpu', 'gpu', 'npu', 'area'] as const) x[k] = x[k]! + (c.stats.x[k] ?? 0) * b.n; r.cpu += Number(c.params.cpu) * b.n; r.gpu += Number(c.params.gpu) * b.n; r.npu += Number(c.params.npu) * b.n; r.stats.score += c.stats.score * b.n; r.stats.cost += c.stats.cost * b.n; r.watt += c.stats.power * b.n * 1.15; r.stats.complexity += 0.25; } else if (b.t === 'ram') { r.ram += b.n; r.watt += b.n * 0.03; r.stats.cost += b.n * 2; } else if (b.t === 'ssd') { r.ssd += b.n; r.watt += 6 + b.n * 0.15; r.stats.cost += b.n * 45; } else if (b.t === 'net') { r.net += b.n; r.watt += 8 + b.n * 0.05; r.stats.cost += b.n * 0.8; } else if (b.t === 'power') { r.supply += b.n; r.stats.cost += b.n * 0.12; } else { r.cooling += b.n; r.watt += b.n * 0.03; r.stats.cost += b.n * 0.1; } }
  r.stats.power = r.watt; /* Grobe Faustregel: 4-Bit-Gewichte plus Arbeitsraum, etwa 0,6 GB je Milliarde Parameter */ r.model = r.ram / 0.6; return r;
}
export function rackIssues(r: Rack, cat: Cat = 'server'): { level: 'error' | 'warn'; text: string }[] {
  const o: { level: 'error' | 'warn'; text: string }[] = []; if (!r.cpu) o.push({ level: 'error', text: 'Es fehlt ein Chip mit Prozessorkernen. Setz mindestens eine Prozessorkarte ein.' }); if (!r.ram) o.push({ level: 'error', text: 'Ohne Arbeitsspeicher startet das Gerät nicht.' }); if (!r.supply) o.push({ level: 'error', text: 'Es fehlt ein Netzteil.' }); else if (r.supply < r.watt) o.push({ level: 'warn', text: `Das Gerät braucht bis zu ${Math.round(r.watt).toLocaleString('de-DE')} W, die Netzteile liefern ${Math.round(r.supply).toLocaleString('de-DE')} W. Es läuft dadurch langsamer.` }); if (r.cooling < r.watt) o.push({ level: 'warn', text: `Die Kühlung schafft ${Math.round(r.cooling).toLocaleString('de-DE')} W von ${Math.round(r.watt).toLocaleString('de-DE')} W Abwärme. Die Chips drosseln.` }); if (!r.ssd) o.push({ level: 'warn', text: 'Ohne Speicherplatten gehen Daten beim Ausschalten verloren.' }); if (!r.net && cat === 'server') o.push({ level: 'warn', text: 'Ohne Netzwerk erreicht kein Gerät den Server.' }); return o;
}
/** Passt Netzteile und Kühlung mit etwas Reserve an den Bedarf an und ergänzt sie, wenn sie fehlen. */
export function balanceBays(s: GameState, sp: ProductSpec): (Bay | null)[] {
  let l = (sp.bays ?? []).map(b => b ? { ...b } : null); for (const t of ['power', 'cool', 'cpu', 'ram'] as BayType[]) if (!l.some(b => b?.t === t)) { const i = l.indexOf(null); if (i >= 0) l[i] = bay(t); else if (l.length < 48) l = [...l, bay(t)]; }
  for (let k = 0; k < 3; k++) { const r = rackOf(s, { ...sp, bays: l }); for (const [t, k2, base] of [['power', 1.25, 0], ['cool', 1.2, 150]] as [BayType, number, number][]) { const m = l.filter(b => b?.t === t) as Bay[]; for (const b of m) b.n = Math.max(BAYS[t].min, Math.min(BAYS[t].max, Math.ceil((r.watt * k2 - base) / m.length / 100) * 100)); } } return l;
}
/** Raster der Einschübe in der Front. Oberfläche und 3D-Modell nutzen dasselbe. */
export function bayGrid(sp: Pick<ProductSpec, 'w' | 'h' | 'bays'>): { cols: number; rows: number } { const n = Math.max(1, sp.bays?.length ?? 1); let best = { cols: n, rows: 1 }, q = 1e9; for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), a = (sp.h - 40) / rows / ((sp.w - 32) / cols), v = Math.abs(Math.log(a / 2.7)) + (cols * rows - n) * 0.12; if (v < q) { q = v; best = { cols, rows }; } } return best; }
/** Gehäusegröße, bei der n Einschübe gut hineinpassen. */
export function caseFor(n: number, cat: Cat = 'server'): { w: number; h: number } { const cols = cat === 'tower' ? n <= 4 ? 4 : n <= 6 ? 3 : n <= 16 ? 4 : n <= 24 ? 6 : 8 : n <= 4 ? 4 : n <= 6 ? 6 : n <= 8 ? 8 : n <= 12 ? 6 : 8, rows = Math.ceil(n / cols); return { w: cols * 56 + 34, h: rows * 152 + 46 }; }
/** So viele Einschübe passen in ein Gehäuse dieser Breite und Höhe. */
export const baysFor = (w: number, h: number): number => Math.min(72, Math.max(1, Math.floor((w - 32) / 54)) * Math.max(1, Math.floor((h - 40) / 146)));
/** Tiefere Gehäuse fassen längere Karten: mehr Chips, Speicher und Platten je Einschub. */
export const bayMax = (sp: Pick<ProductSpec, 'cat' | 'd'>, t: BayType): number => { const B = BAYS[t]; return Math.floor(B.max * Math.max(1, sp.d / (sp.cat === 'tower' ? 420 : 480)) / B.step) * B.step; };
export const BAY_COUNTS = [4, 6, 8, 12, 16, 24, 32, 48];
export function resizeBays(l: (Bay | null)[], n: number): (Bay | null)[] { const full = l.filter(Boolean) as Bay[]; return Array.from({ length: Math.max(n, full.length) }, (_, i) => (n < l.length ? full[i] : l[i]) ?? null); }

/* ---------- Hologramm ---------- */
export const HOLO_WHAT: Record<string, string> = { mirror: 'Bildschirm spiegeln', assist: 'KI-Assistent', device: 'Eigenes Gerät', globe: 'Weltkugel', heart: 'Herz', dna: 'DNA', city: 'Stadt', text: 'Schriftzug' };
export const HOLO_LIMIT = { size: [80, 2000], lumen: [200, 30000], pts: [1, 2000], spin: [0, 60] } as const;
export const defHolo = (): Holo => ({ what: 'assist', color: '#35b6ff', size: 230, lumen: 1500, pts: 40, spin: 8 });
export function holoStats(sp: ProductSpec): { q: number; watt: number; glow: number; issues: { level: 'warn'; text: string }[] } { const h = sp.holo ?? defHolo(), glow = h.lumen / Math.pow(h.size / 100, 2), issues: { level: 'warn'; text: string }[] = []; if (glow < 110) issues.push({ level: 'warn', text: 'Für diese Größe ist das Hologramm blass. Mehr Lichtstärke macht es kräftiger.' }); if (h.pts / Math.pow(h.size / 100, 3) < 0.9) issues.push({ level: 'warn', text: 'Bei dieser Größe sind einzelne Bildpunkte zu sehen. Mehr Bildpunkte machen es feiner.' }); if (h.size > Math.max(sp.w, sp.d) * 3.5) issues.push({ level: 'warn', text: 'Der Sockel ist klein für ein so großes Hologramm. Ein breiterer Sockel strahlt gleichmäßiger.' }); return { q: 74 * Math.pow(h.lumen / 1500, 0.2) * Math.pow(h.pts / 40, 0.14) * Math.pow(h.size / 230, 0.12), watt: 3 + h.lumen / 90, glow, issues }; }

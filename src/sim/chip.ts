import type { ChipBlock, ChipPlan, Params } from './types.ts';
import { clamp } from './rng.ts';

/** Bausteine, die sich auf dem Silizium platzieren lassen. heat: relative Wärme je Fläche. */
export const BLOCKS: Record<string, { name: string; color: string; text: string; heat: number; compute?: boolean }> = {
  p: { name: 'Leistungskern', color: '#e0653a', text: 'Schnelle Prozessorkerne für anspruchsvolle Aufgaben.', heat: 1, compute: true },
  e: { name: 'Sparkern', color: '#d9a441', text: 'Kleine Kerne für den Alltag, sehr sparsam.', heat: 0.35, compute: true },
  g: { name: 'Grafik', color: '#3f8fd2', text: 'Berechnet Bilder, Videos und 3D.', heat: 0.8, compute: true },
  n: { name: 'KI-Einheit', color: '#8a63d2', text: 'Führt neuronale Netze direkt auf dem Gerät aus.', heat: 0.6, compute: true },
  c: { name: 'Cache', color: '#3aa88a', text: 'Schneller Zwischenspeicher, beschleunigt verbundene Kerne.', heat: 0.12 },
  m: { name: 'Speichercontroller', color: '#5f9e3f', text: 'Verbindet den Chip mit dem Arbeitsspeicher.', heat: 0.2 },
  i: { name: 'Ein- und Ausgabe', color: '#8c8f96', text: 'Anschlüsse, Display, Kamera und Sicherheit.', heat: 0.15 },
  f: { name: 'Funkmodem', color: '#c65b8d', text: 'Mobilfunk und WLAN.', heat: 0.3 },
};
export const area = (b: ChipBlock) => b.w * b.h;
/** Flächenbedarf je Funktionseinheit gegenüber 3 nm */
const scale = (node: number, arch: number) => Math.pow(node / 3, 1.1) * (1 + 0.04 * (arch - 1));
export const hits = (a: ChipBlock, b: ChipBlock) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
export const inside = (p: ChipPlan, b: ChipBlock) => b.x >= -1e-6 && b.y >= -1e-6 && b.x + b.w <= p.w + 1e-6 && b.y + b.h <= p.h + 1e-6;
export const blockAt = (p: ChipPlan, x: number, y: number, tol = 0) => p.blocks.findIndex(b => x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol);
/** Verbundene Blockpaare. Eine Leitung zählt, wenn beide Enden auf verschiedenen Blöcken liegen. */
export function links(p: ChipPlan): [number, number, number][] { const o: [number, number, number][] = []; for (const w of p.wires) { const a = blockAt(p, w[0]!, w[1]!, 0.25), b = blockAt(p, w.at(-2)!, w.at(-1)!, 0.25); let l = 0; for (let i = 2; i < w.length; i += 2) l += Math.hypot(w[i]! - w[i - 2]!, w[i + 1]! - w[i - 1]!); if (a >= 0 && b >= 0 && a !== b) o.push([a, b, l]); } return o; }
export function units(b: ChipBlock, node: number, arch: number): number { return b.n ?? autoUnits(b, node, arch); }
/** So viele Einheiten passen bei üblicher Dichte auf die Fläche. */
export function autoUnits(b: ChipBlock, node: number, arch: number): number { const a = area(b) / scale(node, arch); return b.t === 'p' ? Math.max(1, Math.round(a / 3.6)) : b.t === 'e' ? Math.max(1, Math.round(a / 1.3)) : b.t === 'g' ? Math.max(1, Math.round(a / 4.5)) : b.t === 'n' ? Math.max(5, Math.round(a / 0.35 / 5) * 5) : +(a * 1.6).toFixed(1); }
export const unitText = (b: ChipBlock, node: number, arch: number) => { const u = units(b, node, arch); return b.t === 'n' ? `${u} TOPS` : b.t === 'c' ? `${u.toLocaleString('de-DE')} MB` : ['p', 'e', 'g'].includes(b.t) ? `${u} ${u === 1 ? 'Kern' : 'Kerne'}` : ''; };
export interface ChipResult { params: Params; tips: string[]; temp: number; used: number; linked: number; cache: number }
/** Leitet aus dem gezeichneten Grundriss die technischen Werte ab. max begrenzt auf den Stand der Technik. */
export function deriveChip(p: ChipPlan, base: Params, max: { cpu: number; gpu: number; npu: number }): ChipResult {
  const node = Number(base.node) || 3, arch = Number(base.arch) || 1, die = p.w * p.h, sum = (t: string) => p.blocks.reduce((a, b) => a + (b.t === t ? units(b, node, arch) : 0), 0), has = (t: string) => p.blocks.some(b => b.t === t), tips: string[] = [];
  const L = links(p), good = new Set<number>(); let len = 0; const helpful = (b?: ChipBlock) => b?.t === 'c' || b?.t === 'm'; for (const [a, b, l] of L) { if (helpful(p.blocks[b])) good.add(a); if (helpful(p.blocks[a])) good.add(b); len += l; }
  let ca = 0, cl = 0; p.blocks.forEach((b, i) => { if (BLOCKS[b.t]!.compute) { ca += area(b); if (good.has(i)) cl += area(b); } }); const linked = ca ? cl / ca : 0, cache = p.blocks.reduce((a, b) => a + (b.t === 'c' ? area(b) : 0), 0) / die, used = p.blocks.reduce((a, b) => a + area(b), 0) / die;
  /* Mehr Kerne als üblich auf gleicher Fläche: mehr Leistung, aber auch mehr Hitze */ const dn = (b: ChipBlock) => Math.sqrt(Math.max(0.3, units(b, node, arch) / autoUnits(b, node, arch))); let hot = 0; for (let i = 0; i < p.blocks.length; i++) for (let j = i + 1; j < p.blocks.length; j++) { const a = p.blocks[i]!, b = p.blocks[j]!, h = Math.min(BLOCKS[a.t]!.heat, BLOCKS[b.t]!.heat); if (h < 0.5) continue; const dx = Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), dy = Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h); if (Math.hypot(dx, dy) < 0.5) hot += h; }
  const clock = Number(base.clock) || 3, dens = p.blocks.reduce((a, b) => a + area(b) * BLOCKS[b.t]!.heat * dn(b), 0) / die, temp = 34 + dens * 44 * Math.pow(clock / 3.6, 1.6) * Math.pow(node / 3, 0.35) + Math.min(14, hot * 2.4);
  const boost = clamp(1 + Math.min(0.22, cache * 1.1) + 0.2 * linked - 0.12 * (1 - linked) - (has('m') ? 0 : 0.12) - Math.min(0.05, L.length ? len / L.length / (p.w + p.h) * 0.08 : 0) - Math.max(0, temp - 78) * 0.006, 0.55, 1.5);
  if (!has('p') && !has('e')) tips.push(has('g') || has('n') ? `Reiner ${has('g') ? 'Grafikchip' : 'KI-Chip'}: Er arbeitet im Server oder als Zusatzchip neben einem Chip mit Prozessorkernen.` : 'Der Chip ist noch leer. Zeichne mindestens einen Rechenblock.'); if (!has('m')) tips.push('Ein Speichercontroller fehlt. Dadurch warten alle Einheiten auf Daten.'); if (!has('c')) tips.push('Cache neben den Kernen macht den Chip spürbar schneller.');
  const open = p.blocks.filter((b, i) => BLOCKS[b.t]!.compute && !good.has(i)); if (open.length && (has('c') || has('m'))) tips.push(`${BLOCKS[open[0]!.t]!.name} ist noch nicht mit Cache oder Speichercontroller verbunden. Zieh eine Leitung.`); if (hot > 1.4) tips.push('Heiße Blöcke liegen direkt nebeneinander. Setz Cache oder Abstand dazwischen.'); if (!has('i')) tips.push('Ohne Ein- und Ausgabe fehlen Display und Anschlüsse.'); if (used < 0.6) tips.push(`${Math.round((1 - used) * 100)} % der Fläche sind leer. Ein kleinerer Chip wäre sparsamer.`);
  return { params: { ...base, cpu: clamp(Math.round(sum('p') + sum('e') * 0.45), 0, max.cpu), gpu: clamp(sum('g'), 0, max.gpu), npu: clamp(sum('n'), 0, max.npu), boost: +boost.toFixed(3), die: +die.toFixed(1) }, tips, temp, used, linked, cache };
}
/** Spezialchip: vier gleiche Rechenblöcke um einen großen Cache, sonst nur das Nötigste. */
export function soloPlan(t: 'g' | 'p' | 'n', w: number, h: number, n: number): ChipPlan {
  const r = (v: number) => Math.round(v * 10) / 10, f = (k: string, x: number, y: number, a: number, b: number, q?: number): ChipBlock => ({ t: k, x: r(x * w), y: r(y * h), w: r(a * w), h: r(b * h), ...(q ? { n: q } : {}) }), blocks = [f('m', 0.04, 0.03, 0.92, 0.09), f(t, 0.04, 0.16, 0.39, 0.32, Math.ceil(n / 4)), f(t, 0.57, 0.16, 0.39, 0.32, Math.ceil(n / 4)), f('c', 0.45, 0.16, 0.1, 0.67), f(t, 0.04, 0.51, 0.39, 0.32, Math.floor(n / 4)), f(t, 0.57, 0.51, 0.39, 0.32, Math.floor(n / 4)), f('m', 0.04, 0.87, 0.45, 0.1), f('i', 0.53, 0.87, 0.43, 0.1)];
  return { w, h, blocks, wires: [[0.4, 0.3], [0.6, 0.3], [0.4, 0.68], [0.6, 0.68]].map(([x, y]) => [r(x! * w), r(y! * h), r(0.5 * w), r(y! * h)]) };
}
export const SOLO: { role: 'gpu' | 'cpu' | 'npu'; name: string; text: string; node: string; plan: () => ChipPlan }[] = [
  { role: 'gpu', name: 'Nur Grafik', text: '512 GPU-Kerne, keine Prozessorkerne', node: '2', plan: () => soloPlan('g', 34, 30, 512) }, { role: 'cpu', name: 'Nur Leistung', text: '128 Leistungskerne, keine Grafik', node: '2', plan: () => soloPlan('p', 28, 24, 128) }, { role: 'npu', name: 'Nur KI', text: '4.000 TOPS für neuronale Netze', node: '2', plan: () => soloPlan('n', 30, 26, 4000) },
];
/** Vorlagen als Ausgangspunkt. */
export const TEMPLATES: { name: string; node: string; plan: () => ChipPlan }[] = [
  { name: 'Handy', node: '3', plan: () => make(10, 10) }, { name: 'Laptop, 24 GPU-Kerne', node: '3', plan: () => make(16, 14, 24, 12) }, { name: 'Profi, 80 GPU-Kerne', node: '2', plan: () => make(24, 20, 80, 24) }, { name: 'Extrem, 500 GPU-Kerne', node: '1', plan: () => make(36, 30, 500, 64) },
];
function make(w: number, h: number, gpu?: number, cpu?: number): ChipPlan { const f = (t: string, x: number, y: number, a: number, b: number, n?: number): ChipBlock => { const r = (v: number) => Math.round(v * 10) / 10; return { t, x: r(x * w), y: r(y * h), w: r(a * w), h: r(b * h), ...(n ? { n } : {}) }; }, P = (l: number[]) => l.map((v, i) => Math.round(v * (i % 2 ? h : w) * 10) / 10); return { w, h, blocks: [f('p', 0.05, 0.05, 0.38, 0.28, cpu), f('e', 0.05, 0.54, 0.25, 0.2), f('c', 0.05, 0.36, 0.38, 0.15), f('g', 0.47, 0.05, 0.48, 0.48, gpu), f('n', 0.34, 0.56, 0.27, 0.18), f('m', 0.05, 0.78, 0.56, 0.17), f('i', 0.65, 0.57, 0.3, 0.38)], wires: [P([0.24, 0.28, 0.24, 0.42]), P([0.17, 0.58, 0.17, 0.46]), P([0.55, 0.5, 0.55, 0.545, 0.32, 0.545, 0.32, 0.82]), P([0.48, 0.7, 0.48, 0.82])] }; }
export const starterPlan = (): ChipPlan => TEMPLATES[0]!.plan();

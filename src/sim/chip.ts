import type { ChipBlock, ChipPlan, LayerType, Params } from './types.ts';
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
/** Schichten, die sich auf den Chip stapeln lassen. warm: zusätzliche Grad je Schicht. */
export const LAYERS: Record<LayerType, { name: string; color: string; text: string; warm: number }> = {
  c: { name: 'Cache-Schicht', color: '#3aa88a', text: 'Mehr schneller Zwischenspeicher direkt über den Kernen.', warm: 2 },
  m: { name: 'Speicher-Schicht', color: '#5f9e3f', text: 'Arbeitsspeicher auf dem Chip, sehr kurze Wege.', warm: 3 },
  n: { name: 'KI-Schicht', color: '#8a63d2', text: 'Eine ganze Lage nur für neuronale Netze.', warm: 6 },
  g: { name: 'Grafik-Schicht', color: '#3f8fd2', text: 'Eine zweite Lage voller GPU-Kerne.', warm: 9 },
};
export const MAX_LAYERS = 12, DIES = [1, 2, 4, 6, 8];
/** Anordnung der verbundenen Chips: Spalten und Reihen */
export const dieGrid = (n = 1): [number, number] => n <= 1 ? [1, 1] : n === 2 ? [2, 1] : [Math.ceil(n / 2), 2];
/** Zusätzliche Kerne aus Schichten, für einen einzelnen Chip */
export const layerUnits = (p: ChipPlan, t: 'n' | 'g', node: number, arch: number) => (p.layers ?? []).filter(l => l === t).length * autoUnits({ t, x: 0, y: 0, w: p.w * 0.9, h: p.h * 0.9 }, node, arch);
/** Temperaturkarte aus nx mal ny Feldern, Werte in Grad. Heiße Blöcke strahlen auf ihre Nachbarn ab. */
export function heatMap(p: ChipPlan, clock: number, node: number, arch: number, nx = 48, ny = 48): Float32Array {
  const q = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const b = p.blocks[blockAt(p, (i + 0.5) / nx * p.w, (j + 0.5) / ny * p.h)]; if (b) q[j * nx + i] = BLOCKS[b.t]!.heat * Math.sqrt(Math.max(0.3, units(b, node, arch) / autoUnits(b, node, arch))); }
  for (let k = 0; k < 10; k++) { const o = q.slice(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const g = (a: number, b: number) => o[Math.max(0, Math.min(ny - 1, b)) * nx + Math.max(0, Math.min(nx - 1, a))]!; q[j * nx + i] = o[j * nx + i]! * 0.4 + (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1)) * 0.15; } }
  const k = 46 * Math.pow(clock / 3.6, 1.6) * Math.pow(node / 3, 0.35), warm = (p.layers ?? []).reduce((a, l) => a + LAYERS[l].warm, 0); return q.map(v => 34 + v * k + warm);
}
export const area = (b: ChipBlock) => b.w * b.h;
/** Flächenbedarf je Funktionseinheit gegenüber 3 nm */
const scale = (node: number, arch: number) => Math.pow(node / 3, 1.1) * (1 + 0.04 * (arch - 1));
export const hits = (a: ChipBlock, b: ChipBlock) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
export const inside = (p: ChipPlan, b: ChipBlock) => b.x >= -1e-6 && b.y >= -1e-6 && b.x + b.w <= p.w + 1e-6 && b.y + b.h <= p.h + 1e-6;
export const blockAt = (p: ChipPlan, x: number, y: number, tol = 0) => p.blocks.findIndex(b => x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol);
/** Verbundene Blockpaare. Eine Leitung zählt, wenn beide Enden auf verschiedenen Blöcken liegen. */
export function links(p: ChipPlan): [number, number, number][] { const o: [number, number, number][] = []; for (const w of p.wires) { const a = blockAt(p, w[0]!, w[1]!, 0.25), b = blockAt(p, w.at(-2)!, w.at(-1)!, 0.25); let l = 0; for (let i = 2; i < w.length; i += 2) l += Math.hypot(w[i]! - w[i - 2]!, w[i + 1]! - w[i - 1]!); if (a >= 0 && b >= 0 && a !== b) o.push([a, b, l]); } return o; }
export const MAX_DIE = 200;
/** Verschiebt Leitungsenden mit ihren Blöcken und hält gerade Leitungen gerade. */
function follow(p: ChipPlan, blocks: ChipBlock[]): number[][] {
  const r = (v: number) => Math.round(v * 10) / 10; return p.wires.map(l => { const n = [...l]; for (const e of [0, l.length - 2]) { const i = blockAt(p, l[e]!, l[e + 1]!, 0.25), o = p.blocks[i], b = blocks[i]; if (!o || !b) continue; const x = r(Math.max(b.x, Math.min(b.x + b.w, l[e]! + b.x - o.x))), y = r(Math.max(b.y, Math.min(b.y + b.h, l[e + 1]! + b.y - o.y))), q = e ? e - 2 : 2; if (x === l[e] && y === l[e + 1]) continue; if (l.length > 4) { if (Math.abs(l[q]! - l[e]!) < 1e-6) n[q] = x; else if (Math.abs(l[q + 1]! - l[e + 1]!) < 1e-6) n[q + 1] = y; } n[e] = x; n[e + 1] = y; }
    return n; });
}
/** Setzt einen Block genau dorthin, wo er gezeichnet wurde. Was im Weg liegt, rückt zur Seite, und die Fläche wächst mit. k = −1: neuer Block. */
export function settle(p: ChipPlan, g: ChipBlock, k: number): ChipPlan | null {
  const r = (v: number) => Math.round(v * 10) / 10, me: ChipBlock = { ...g, w: r(Math.max(0.6, g.w)), h: r(Math.max(0.6, g.h)), x: r(Math.max(0, g.x)), y: r(Math.max(0, g.y)) }, at = k < 0 ? p.blocks.length : k, out = [...p.blocks]; out[at] = me; const fix: ChipBlock[] = [me], todo: number[] = [];
  out.forEach((b, i) => { if (i !== at) (hits(b, me) ? todo : fix).push((hits(b, me) ? i : b) as never); });
  for (const i of todo) { const b = out[i]!, xs = [b.x, 0, ...fix.flatMap(f => [f.x + f.w, f.x - b.w])], ys = [b.y, 0, ...fix.flatMap(f => [f.y + f.h, f.y - b.h])]; let best = b, low = Infinity; for (const x of xs) for (const y of ys) { if (x < -1e-6 || y < -1e-6) continue; const over = Math.max(0, x + b.w - p.w) + Math.max(0, y + b.h - p.h), d = Math.hypot(x - b.x, y - b.y) + over * 3; if (d >= low) continue; const c = { ...b, x: Math.max(0, r(x)), y: Math.max(0, r(y)) }; if (!fix.some(f => hits(f, c))) { low = d; best = c; } } out[i] = best; fix.push(best); }
  const w = r(Math.max(p.w, ...out.map(b => b.x + b.w))), h = r(Math.max(p.h, ...out.map(b => b.y + b.h))); return w > MAX_DIE || h > MAX_DIE ? null : { ...p, w, h, blocks: out, wires: follow(p, out) };
}
/** Vergrößert oder verkleinert den ganzen Grundriss. Feste Kernzahlen bleiben. */
export function scalePlan(p: ChipPlan, fx: number, fy = fx): ChipPlan { const r = (v: number) => Math.round(v * 100) / 100; return { ...p, w: r(p.w * fx), h: r(p.h * fy), blocks: p.blocks.map(b => ({ ...b, x: r(b.x * fx), y: r(b.y * fy), w: r(b.w * fx), h: r(b.h * fy) })), wires: p.wires.map(l => l.map((v, i) => r(v * (i % 2 ? fy : fx)))) }; }
/** Faktor, um den die Fläche wachsen muss, damit alle Kerne in üblicher Dichte Platz haben. */
export function needScale(p: ChipPlan, node: number, arch: number): number { let f = 0; for (const b of p.blocks) if (BLOCKS[b.t]!.compute && b.n) f = Math.max(f, b.n / autoUnits(b, node, arch)); return Math.sqrt(f); }
export function units(b: ChipBlock, node: number, arch: number): number { return b.n ?? autoUnits(b, node, arch); }
/** So viele Einheiten passen bei üblicher Dichte auf die Fläche. */
export function autoUnits(b: ChipBlock, node: number, arch: number): number { const a = area(b) / scale(node, arch); return b.t === 'p' ? Math.max(1, Math.round(a / 3.6)) : b.t === 'e' ? Math.max(1, Math.round(a / 1.3)) : b.t === 'g' ? Math.max(1, Math.round(a / 4.5)) : b.t === 'n' ? Math.max(5, Math.round(a / 0.35 / 5) * 5) : +(a * 1.6).toFixed(1); }
export const unitText = (b: ChipBlock, node: number, arch: number) => { const u = units(b, node, arch); return b.t === 'n' ? `${u.toLocaleString('de-DE')} TOPS` : b.t === 'c' ? `${u.toLocaleString('de-DE')} MB` : ['p', 'e', 'g'].includes(b.t) ? `${u.toLocaleString('de-DE')} ${u === 1 ? 'Kern' : 'Kerne'}` : ''; };
export interface ChipResult { params: Params; tips: string[]; temp: number; used: number; linked: number; cache: number }
/** Leitet aus dem gezeichneten Grundriss die technischen Werte ab. max begrenzt auf den Stand der Technik. */
export function deriveChip(p: ChipPlan, base: Params, max: { cpu: number; gpu: number; npu: number }): ChipResult {
  const node = Number(base.node) || 3, arch = Number(base.arch) || 1, die = p.w * p.h, layers = p.layers ?? [], many = p.dies ?? 1, /* Verbundene Chips verlieren wenig an der Brücke */ joined = many > 1 ? many * (1 - 0.02 * Math.log2(many)) : 1, count = (t: LayerType) => layers.filter(l => l === t).length, sum = (t: string) => p.blocks.reduce((a, b) => a + (b.t === t ? units(b, node, arch) : 0), 0), has = (t: string) => p.blocks.some(b => b.t === t), tips: string[] = [];
  const L = links(p), good = new Set<number>(); let len = 0; const helpful = (b?: ChipBlock) => b?.t === 'c' || b?.t === 'm'; for (const [a, b, l] of L) { if (helpful(p.blocks[b])) good.add(a); if (helpful(p.blocks[a])) good.add(b); len += l; }
  let ca = 0, cl = 0; p.blocks.forEach((b, i) => { if (BLOCKS[b.t]!.compute) { ca += area(b); if (good.has(i)) cl += area(b); } }); const linked = ca ? cl / ca : 0, cache = p.blocks.reduce((a, b) => a + (b.t === 'c' ? area(b) : 0), 0) / die, used = p.blocks.reduce((a, b) => a + area(b), 0) / die;
  /* Mehr Kerne als üblich auf gleicher Fläche: mehr Leistung, aber auch mehr Hitze */ const dn = (b: ChipBlock) => Math.sqrt(Math.max(0.3, units(b, node, arch) / autoUnits(b, node, arch))); let hot = 0; for (let i = 0; i < p.blocks.length; i++) for (let j = i + 1; j < p.blocks.length; j++) { const a = p.blocks[i]!, b = p.blocks[j]!, h = Math.min(BLOCKS[a.t]!.heat, BLOCKS[b.t]!.heat); if (h < 0.5) continue; const dx = Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), dy = Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h); if (Math.hypot(dx, dy) < 0.5) hot += h; }
  const clock = Number(base.clock) || 3, dens = p.blocks.reduce((a, b) => a + area(b) * BLOCKS[b.t]!.heat * dn(b), 0) / die, temp = 34 + dens * 44 * Math.pow(clock / 3.6, 1.6) * Math.pow(node / 3, 0.35) + Math.min(14, hot * 2.4) + layers.reduce((a, l) => a + LAYERS[l].warm, 0) + (many - 1) * 0.8;
  const boost = clamp(1 + Math.min(0.22, cache * 1.1) + (1 - Math.pow(0.72, count('c') + count('m') * 1.2)) * 0.45 + 0.2 * linked - 0.12 * (1 - linked) - (has('m') ? 0 : 0.12) - Math.min(0.05, L.length ? len / L.length / (p.w + p.h) * 0.08 : 0) - Math.max(0, temp - 78) * 0.006, 0.55, 1.9);
  if (!has('p') && !has('e')) tips.push(has('g') || has('n') ? `Reiner ${has('g') ? 'Grafikchip' : 'KI-Chip'}: Er arbeitet im Server oder als Zusatzchip neben einem Chip mit Prozessorkernen.` : 'Der Chip ist noch leer. Zeichne mindestens einen Rechenblock.'); if (!has('m')) tips.push('Ein Speichercontroller fehlt. Dadurch warten alle Einheiten auf Daten.'); if (!has('c')) tips.push('Cache neben den Kernen macht den Chip spürbar schneller.');
  const open = p.blocks.filter((b, i) => BLOCKS[b.t]!.compute && !good.has(i)); if (open.length && (has('c') || has('m'))) tips.push(`${BLOCKS[open[0]!.t]!.name} ist noch nicht mit Cache oder Speichercontroller verbunden. Zieh eine Leitung.`); if (hot > 1.4) tips.push('Heiße Blöcke liegen direkt nebeneinander. Setz Cache oder Abstand dazwischen.'); if (!has('i')) tips.push('Ohne Ein- und Ausgabe fehlen Display und Anschlüsse.'); if (used < 0.6) tips.push(`${Math.round((1 - used) * 100)} % der Fläche sind leer. Ein kleinerer Chip wäre sparsamer.`);
  if (temp > 90 && layers.length) tips.push('Die Schichten stauen die Wärme. Nimm eine Schicht weg oder senke den Takt.');
  return { params: { ...base, cpu: clamp(Math.round((sum('p') + sum('e') * 0.45) * joined), 0, max.cpu), gpu: clamp(Math.round((sum('g') + layerUnits(p, 'g', node, arch)) * joined), 0, max.gpu), npu: clamp(Math.round((sum('n') + layerUnits(p, 'n', node, arch)) * joined), 0, max.npu), boost: +boost.toFixed(3), die: +(die * many * (1 + layers.length * 0.15)).toFixed(1) }, tips, temp, used, linked, cache };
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
  { name: 'Handy', node: '3', plan: () => make(10, 10) }, { name: 'Laptop, 24 GPU-Kerne', node: '3', plan: () => make(16, 14, 24, 12) }, { name: 'Profi, 80 GPU-Kerne', node: '2', plan: () => make(24, 20, 80, 24) }, { name: 'Extrem, 500 GPU-Kerne', node: '1', plan: () => make(36, 30, 500, 64) }, { name: 'Gigant, 10.000 GPU-Kerne', node: '0.5', plan: () => make(90, 76, 10000, 512) },
];
function make(w: number, h: number, gpu?: number, cpu?: number): ChipPlan { const f = (t: string, x: number, y: number, a: number, b: number, n?: number): ChipBlock => { const r = (v: number) => Math.round(v * 10) / 10; return { t, x: r(x * w), y: r(y * h), w: r(a * w), h: r(b * h), ...(n ? { n } : {}) }; }, P = (l: number[]) => l.map((v, i) => Math.round(v * (i % 2 ? h : w) * 10) / 10); return { w, h, blocks: [f('p', 0.05, 0.05, 0.38, 0.28, cpu), f('e', 0.05, 0.54, 0.25, 0.2), f('c', 0.05, 0.36, 0.38, 0.15), f('g', 0.47, 0.05, 0.48, 0.48, gpu), f('n', 0.34, 0.56, 0.27, 0.18), f('m', 0.05, 0.78, 0.56, 0.17), f('i', 0.65, 0.57, 0.3, 0.38)], wires: [P([0.24, 0.28, 0.24, 0.42]), P([0.17, 0.58, 0.17, 0.46]), P([0.55, 0.5, 0.55, 0.545, 0.32, 0.545, 0.32, 0.82]), P([0.48, 0.7, 0.48, 0.82])] }; }
export const starterPlan = (): ChipPlan => TEMPLATES[0]!.plan();
/** Ergänzt fehlende Bausteine und verbindet jeden Rechenblock mit Cache oder Speichercontroller. Vorhandenes bleibt erhalten. */
export function improve(p: ChipPlan): ChipPlan {
  let q = p; const r = (v: number) => Math.round(v * 10) / 10, has = (t: string) => q.blocks.some(b => b.t === t), put = (t: string, x: number, y: number, w: number, h: number) => { const n = settle(q, { t, x, y, w: Math.max(0.8, w), h: Math.max(0.8, h) }, -1); if (n) q = n; };
  if (!q.blocks.some(b => BLOCKS[b.t]!.compute)) return p;
  if (!has('c')) put('c', r(q.w + 0.3), 0.3, r(q.w * 0.14), r(q.h - 0.6));
  if (!has('m') || !has('i')) { const y = r(q.h + 0.3), h = r(q.h * 0.12), both = !has('m') && !has('i'), w = q.w - 0.6; if (!has('m')) put('m', 0.3, y, r(both ? w * 0.55 : w), h); if (!has('i')) put('i', r(both ? 0.6 + w * 0.55 : 0.3), y, r(both ? w * 0.45 - 0.3 : w), h); }
  const good = new Set<number>(), help = (b?: ChipBlock) => b?.t === 'c' || b?.t === 'm'; for (const [a, b] of links(q)) { if (help(q.blocks[b])) good.add(a); if (help(q.blocks[a])) good.add(b); }
  const wires = [...q.wires]; q.blocks.forEach((b, i) => { if (!BLOCKS[b.t]!.compute || good.has(i)) return; let best: number[] | null = null, low = Infinity; for (const t of q.blocks) { if (!help(t)) continue; /* Endpunkte liegen ein Stück im Block, damit sie eindeutig zählen */ const near = (a: number, l: number, c: number, m: number): [number, number] => { const ia = Math.min(0.4, l / 3), ic = Math.min(0.4, m / 3), lo = Math.max(a + ia, c + ic), hi = Math.min(a + l - ia, c + m - ic); return lo <= hi ? [(lo + hi) / 2, (lo + hi) / 2] : a > c ? [a + ia, c + m - ic] : [a + l - ia, c + ic]; }, [x1, x2] = near(b.x, b.w, t.x, t.w), [y1, y2] = near(b.y, b.h, t.y, t.h), d = Math.abs(x1 - x2) + Math.abs(y1 - y2); if (d < low) { low = d; best = x1 === x2 || y1 === y2 ? [x1, y1, x2, y2] : [x1, y1, x2, y1, x2, y2]; } } if (best) wires.push(best.map(v => Math.round(v * 100) / 100)); });
  return { ...q, wires };
}

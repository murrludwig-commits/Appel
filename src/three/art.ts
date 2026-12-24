import * as THREE from 'three';
import type { Ink, Mark, ProductSpec, Stroke } from '../sim/types.ts';
import { FADES, GRAIN, MARK_FONTS, PAT_IDS } from '../sim/skins.ts';
import { SKIN_COLOR, SKIN_HEAD, SKIN_NORMAL } from './skin.ts';
import { stroke } from './screen.ts';

/** Zeichenfläche eines Geräts: links die Vorderseite, rechts die Rückseite. Die Farbe wird im Shader auf alle Gehäuseteile projiziert. */
export interface ArtBox { x: number; y: number; s: number }
function dot(x: CanvasRenderingContext2D, k: Stroke, a: number, b: number, c: number, d: number, pr: number, S: number): void {
  const w = k.w * S * (k.t === 'marker' ? 1 : 0.35 + pr * 1.1);
  if (k.t === 'spray') { const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / (w * 0.22))); for (let i = 1; i <= n; i++) { const u = a + (c - a) * i / n, v = b + (d - b) * i / n, g = x.createRadialGradient(u, v, 0, u, v, w); g.addColorStop(0, k.c + '26'); g.addColorStop(1, k.c + '00'); x.fillStyle = g; x.fillRect(u - w, v - w, w * 2, w * 2); } return; }
  x.lineWidth = Math.max(0.6, w); x.beginPath(); x.moveTo(a, b); x.lineTo(c + 0.01, d); x.stroke();
}
/** Zeichnet einen Strich ab Punkt `from`, damit beim Malen nur das neue Stück hinzukommt. */
export function paintStroke(x: CanvasRenderingContext2D, k: Stroke, from = 0): void {
  const S = x.canvas.height, p = k.p; if (p.length < 3) return; const X = (i: number) => (p[i]! + 0.5) * S + k.s * S, Y = (i: number) => (0.5 - p[i + 1]!) * S;
  x.save(); x.beginPath(); x.rect(k.s * S, 0, S, S); x.clip(); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = k.c; if (k.t === 'erase') { x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; }
  if (k.t === 'marker') { /* Ein Zug, damit sich Überlappungen nicht abdunkeln */ x.globalAlpha = 0.5; x.lineWidth = k.w * S * 1.6; x.beginPath(); x.moveTo(X(0), Y(0)); for (let i = 3; i < p.length; i += 3) x.lineTo(X(i), Y(i)); if (p.length === 3) x.lineTo(X(0) + 0.01, Y(0)); x.stroke(); }
  else for (let i = Math.max(0, from - 3); i < p.length; i += 3) { const j = Math.max(0, i - 3); if (i === 0 || i >= 3) dot(x, k, X(j), Y(j), X(i), Y(i), p[i + 2]!, S); }
  x.restore();
}
/** Schreibt eine Gravur in eine der beiden Hälften der Zeichenfläche. Hinten wird gespiegelt, weil man von der anderen Seite schaut. */
function putMark(x: CanvasRenderingContext2D, k: Mark, ink: Ink[], c: string): void {
  const S = x.canvas.height, z = k.s * S; x.save(); x.beginPath(); x.rect(k.b * S, 0, S, S); x.clip(); x.translate((k.x + 0.5) * S + k.b * S, (0.5 - k.y) * S); if (k.b) x.scale(-1, 1); x.rotate(k.r * Math.PI / 180); x.fillStyle = c;
  if (k.k === 'logo') { x.translate(-z / 2, -z / 2); x.beginPath(); for (const q of ink) stroke(x, c, q.w * z, q.p, z, z); }
  else { x.font = (MARK_FONTS[k.f] ?? MARK_FONTS.bold!).f.replace('1px', `${z}px`); x.textAlign = 'center'; x.textBaseline = 'middle'; k.t.split('\n').slice(0, 4).forEach((l, i, a) => x.fillText(l, 0, (i - (a.length - 1) / 2) * z * 1.15)); }
  x.restore();
}
const blank = (() => { let t: THREE.DataTexture | null = null; return () => { if (!t) { t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; t.userData.keep = true; } return t; }; })();
export class Art {
  box: ArtBox; side: boolean; c = document.createElement('canvas'); x: CanvasRenderingContext2D; tex: THREE.CanvasTexture; cut: THREE.CanvasTexture | null = null; marks: Mark[]; ink: Ink[]; u: Record<string, { value: unknown }> & { uArtM: { value: THREE.Matrix4 } };
  constructor(box: ArtBox, side: boolean, px: number, marks: Mark[] = [], ink: Ink[] = []) {
    this.box = box; this.side = side; this.marks = marks; this.ink = ink; this.c.width = px * 2; this.c.height = px; this.x = this.c.getContext('2d')!; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    if (marks.length) { const c = document.createElement('canvas'); c.width = px * 2; c.height = px; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; for (const k of marks) if (k.m !== 'print') putMark(x, k, ink, k.m === 'cut' ? '#f00' : k.m === 'metal' ? '#0f0' : '#00f'); this.cut = new THREE.CanvasTexture(c); this.cut.anisotropy = 8; }
    this.u = { uArtM: { value: new THREE.Matrix4() }, uArt: { value: this.tex }, uCut: { value: this.cut ?? blank() }, uBox: { value: new THREE.Vector3(box.x, box.y, box.s) }, uAx: { value: side ? 1 : 0 } };
  }
  paint(l: Stroke[]): void { this.x.clearRect(0, 0, this.c.width, this.c.height); for (const k of this.marks) if (k.m === 'print' || k.m === 'glow') putMark(this.x, k, this.ink, k.c); for (const k of l) paintStroke(this.x, k); this.tex.needsUpdate = true; }
  dispose(): void { this.tex.dispose(); this.cut?.dispose(); }
  /** Ergänzt ein Gehäusematerial um Zeichnung, Maserung, Muster, Verlauf und Gravur. back: gehört zur Rückseite */
  apply(m: THREE.MeshStandardMaterial, id = '', sp?: ProductSpec, back = false): void {
    const mat = GRAIN[id] ?? 0, k = sp?.skin, pat = k && (k.on === 'all' || back) ? PAT_IDS.indexOf(k.pat) + 1 : 0, f = sp?.fade && (sp.fade.on === 'all' || back) ? sp.fade : null, dir = f ? Math.max(0, FADES.findIndex(q => q[0] === f.dir)) : -1, col = (i: number) => new THREE.Color(f?.c[i] ?? '#fff');
    const defs = `#define SK_MAT ${mat}\n#define SK_PAT ${pat}\n${dir >= 0 ? `#define SK_FADE ${dir}\n` : ''}${this.cut ? '#define SK_CUT\n' : ''}`, own = { uPat: { value: new THREE.Vector4(Math.max(0.4, k?.size ?? 1), k?.depth ?? 0, pat ? 1 : 0, 0) }, uF0: { value: col(0) }, uF1: { value: col(1) }, uF2: { value: col(2) }, uFb: { value: new THREE.Vector4(this.box.x, this.box.y, this.side ? this.box.s : sp?.w ?? this.box.s, this.side ? this.box.s : sp?.h ?? this.box.s) } };
    if (mat) { m.bumpMap = null; m.map = null; m.roughnessMap = null; } m.userData.paint = true; m.customProgramCacheKey = () => 'art' + defs; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uArtM; varying vec3 vArtP; varying vec3 vArtN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArtP=(uArtM*modelMatrix*vec4(position,1.)).xyz; vArtN=mat3(uArtM)*(mat3(modelMatrix)*normal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${defs}${SKIN_HEAD}`).replace('#include <color_fragment>', `#include <color_fragment>\n${SKIN_COLOR}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${SKIN_NORMAL}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.8,skCut.r*.6),.16,skCut.g);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-artA*.85; metalnessFactor=mix(metalnessFactor,1.,skCut.g);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skGlow;'); };
  }
  /** Rechnet einen Treffer (Millimeter im Gerät) in Zeichenkoordinaten um. */
  at(p: THREE.Vector3, n: THREE.Vector3): { x: number; y: number; s: 0 | 1 } | null { const [a, c] = this.side ? [p.z, n.x] : [p.x, n.z]; if (Math.abs(c) < 0.14) return null; const x = (a - this.box.x) / this.box.s, y = (p.y - this.box.y) / this.box.s; return Math.abs(x) > 0.5 || Math.abs(y) > 0.5 ? null : { x, y, s: c < 0 ? 1 : 0 }; }
}

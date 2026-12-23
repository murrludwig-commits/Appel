import * as THREE from 'three';
import type { Stroke } from '../sim/types.ts';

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
export class Art {
  box: ArtBox; side: boolean; c = document.createElement('canvas'); x: CanvasRenderingContext2D; tex: THREE.CanvasTexture; u: { uArtM: { value: THREE.Matrix4 }; uArt: { value: THREE.Texture }; uBox: { value: THREE.Vector3 }; uAx: { value: number } };
  constructor(box: ArtBox, side: boolean, px: number) { this.box = box; this.side = side; this.c.width = px * 2; this.c.height = px; this.x = this.c.getContext('2d')!; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.u = { uArtM: { value: new THREE.Matrix4() }, uArt: { value: this.tex }, uBox: { value: new THREE.Vector3(box.x, box.y, box.s) }, uAx: { value: side ? 1 : 0 } }; }
  paint(l: Stroke[]): void { this.x.clearRect(0, 0, this.c.width, this.c.height); for (const k of l) paintStroke(this.x, k); this.tex.needsUpdate = true; }
  /** Ergänzt ein Gehäusematerial um die Zeichnung. */
  apply(m: THREE.MeshStandardMaterial): void {
    m.userData.paint = true; m.customProgramCacheKey = () => 'art'; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uArtM; varying vec3 vArtP; varying vec3 vArtN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArtP=(uArtM*modelMatrix*vec4(position,1.)).xyz; vArtN=mat3(uArtM)*(mat3(modelMatrix)*normal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uArt; uniform vec3 uBox; uniform float uAx; varying vec3 vArtP; varying vec3 vArtN; float artA=0.;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p=uAx>.5?vec3(vArtP.z,vArtP.y,vArtP.x):vArtP, n=normalize(uAx>.5?vec3(vArtN.z,vArtN.y,vArtN.x):vArtN); vec2 q=(p.xy-uBox.xy)/uBox.z+.5; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 a=texture2D(uArt,vec2(q.x*.5+(n.z<0.?.5:0.),q.y)); artA=a.a*smoothstep(.12,.4,abs(n.z)); diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb,artA); } }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-artA*.85;'); };
  }
  /** Rechnet einen Treffer (Millimeter im Gerät) in Zeichenkoordinaten um. */
  at(p: THREE.Vector3, n: THREE.Vector3): { x: number; y: number; s: 0 | 1 } | null { const [a, c] = this.side ? [p.z, n.x] : [p.x, n.z]; if (Math.abs(c) < 0.14) return null; const x = (a - this.box.x) / this.box.s, y = (p.y - this.box.y) / this.box.s; return Math.abs(x) > 0.5 || Math.abs(y) > 0.5 ? null : { x, y, s: c < 0 ? 1 : 0 }; }
}

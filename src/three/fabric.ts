import * as THREE from 'three';
let made: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;
/** Gestrickter Stoff: Maschenreihen mit leicht wechselnder Garnfarbe. Eine Kachel zeigt 12 × 14 Maschen. */
export function knit(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  if (made) return made; const S = 384, nx = 12, ny = 14, one = (color: boolean) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!, cw = S / nx, ch = S / ny; x.fillStyle = color ? '#6d6d6d' : '#161616'; x.fillRect(0, 0, S, S); let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; const tone = Array.from({ length: nx * ny }, () => 0.8 + R() * 0.2);
    for (let j = -1; j <= ny; j++) for (let i = 0; i < nx; i++) { const t = tone[((j + ny) % ny) * nx + i]!; for (const q of [-1, 1]) { x.save(); x.translate((i + 0.5 + q * 0.235) * cw, (j + 0.5) * ch); x.rotate(q * 0.42); const g = x.createLinearGradient(-cw * 0.22, 0, cw * 0.22, 0), v = color ? [0.62, 1, 0.66] : [0.2, 1, 0.2], f = (a: number) => { const n = Math.round(255 * a * (color ? t : 1)); return `rgb(${n},${n},${n})`; }; g.addColorStop(0, f(v[0]!)); g.addColorStop(0.5, f(v[1]!)); g.addColorStop(1, f(v[2]!)); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, cw * 0.225, ch * 0.72, 0, 0, 7); x.fill(); x.restore(); } }
    const o = new THREE.CanvasTexture(c); if (color) o.colorSpace = THREE.SRGBColorSpace; o.wrapS = o.wrapT = THREE.RepeatWrapping; o.anisotropy = 8; o.userData.keep = true; return o; };
  made = { map: one(true), bump: one(false) }; for (const t of [made.map, made.bump]) t.repeat.set(1 / 17, 1 / 17); return made;
}

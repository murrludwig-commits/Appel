import * as THREE from 'three';
import type { Quality } from '../app/store.ts';
export interface Q { level: 'low' | 'medium' | 'high' | 'ultra'; dpr: number; shadows: number; bloom: boolean; mirror: number; people: number; detail: number; glass: boolean; beams: boolean; screenPx: number }
const L: Record<Q['level'], Omit<Q, 'level'>> = {
  low: { dpr: 1, shadows: 0, bloom: false, mirror: 0, people: 6, detail: 3, glass: false, beams: false, screenPx: 192 },
  medium: { dpr: 1.4, shadows: 1024, bloom: false, mirror: 0, people: 12, detail: 4, glass: false, beams: true, screenPx: 256 },
  high: { dpr: 1.75, shadows: 2048, bloom: true, mirror: 0.5, people: 20, detail: 6, glass: false, beams: true, screenPx: 384 },
  ultra: { dpr: 2, shadows: 4096, bloom: true, mirror: 1, people: 32, detail: 8, glass: true, beams: true, screenPx: 512 },
};
export function resolveQuality(q: Quality): Q {
  if (q !== 'auto') return { level: q, ...L[q] }; const cores = navigator.hardwareConcurrency || 4, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, touch = matchMedia('(pointer: coarse)').matches; const lv: Q['level'] = cores <= 3 || mem <= 3 ? 'low' : touch || cores <= 6 ? 'medium' : 'high'; return { level: lv, ...L[lv] };
}
export const levels = ['low', 'medium', 'high', 'ultra'] as const; export const atLevel = (l: Q['level']): Q => ({ level: l, ...L[l] });
/** Studio-Umgebung aus Leuchtflächen: liefert die Spiegelungen auf Glas und Metall ohne externe Bilddateien. */
export function studioEnv(r: THREE.WebGLRenderer, mood = 'day'): THREE.Texture {
  const s = new THREE.Scene(); const M: Record<string, [string, number, string, string]> = { day: ['#c9d3da', 1, '#ffffff', '#8b857b'], warm: ['#a88c6c', 0.7, '#ffd9a6', '#4a3c30'], gallery: ['#7d7f82', 0.5, '#ffffff', '#2f2f31'], launch: ['#2c2634', 0.35, '#ff9d7a', '#141216'] }; const [sky, k, lamp, floor] = M[mood] ?? M.day!;
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(sky).multiplyScalar(k), side: THREE.BackSide })); s.add(room); const p = (w: number, h: number, x: number, y: number, z: number, i: number, c = lamp) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; p(12, 1.2, 0, 4.8, -4, 9); p(12, 1.2, 0, 4.8, 0, 9); p(12, 1.2, 0, 4.8, 4, 9); p(3, 7, -9, 1, 5, 5); p(16, 7, 0, 0.5, 9.6, mood === 'day' ? 4 : 1.2); p(2, 6, 9, 0, -5, 4); p(20, 20, 0, -4.9, 0, 0.5, floor); const g = new THREE.PMREMGenerator(r); const t = g.fromScene(s, 0.03).texture; g.dispose(); s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); return t;
}
export function makeRenderer(q: Q): THREE.WebGLRenderer { const r = new THREE.WebGLRenderer({ antialias: !q.bloom, alpha: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = q.shadows > 0; r.shadowMap.type = THREE.PCFShadowMap; return r; }

import * as THREE from 'three';
/** Bildfüllendes Rechteck für Nachbearbeitung */
export interface Quad { mat: THREE.ShaderMaterial; draw(r: THREE.WebGLRenderer): void; dispose(): void }
export function fsQuad(mat: THREE.ShaderMaterial): Quad { const g = new THREE.PlaneGeometry(2, 2), m = new THREE.Mesh(g, mat), s = new THREE.Scene(), c = new THREE.Camera(); m.frustumCulled = false; s.add(m); return { mat, draw: r => { const e = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(s, c); r.shadowMap.autoUpdate = e; }, dispose: () => { g.dispose(); mat.dispose(); } }; }

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** Liefert die Adresse einer mitgelieferten 3D-Datei. Die Dateien liegen neben der index.html unter assets3d/. */
export const asset = (p: string): string => new URL('assets3d/' + p, document.baseURI).href;

export interface Photo { map: THREE.Texture; normal: THREE.Texture | null; rough: THREE.Texture | null; /** Kantenlänge einer Kachel in Metern */ tile: number }
export interface Kit { mats: Record<string, Photo>; models: Record<string, THREE.Object3D>; sky: Record<string, THREE.Texture> }
const TILE: Record<string, number> = { 'floor.oak': 1.2, 'floor.terrazzo': 2, 'floor.stone': 2, 'floor.concrete': 2, 'wall.oak': 0.9, 'wall.walnut': 1.8, 'wall.plaster-white': 1, 'wall.concrete': 2.3, 'wall.stone': 1.5, 'fabric.boucle': 0.33 };
/** Mittlere Farbe der Fotos (linear), damit sich jedes Material auf eine Sollfarbe abgleichen lässt. */
const MEAN: Record<string, [number, number, number]> = { 'fabric.boucle': [0.239, 0.204, 0.166], 'floor.concrete': [0.092, 0.047, 0.022], 'floor.oak': [0.364, 0.181, 0.089], 'floor.stone': [0.281, 0.239, 0.185], 'floor.terrazzo': [0.254, 0.156, 0.098], 'wall.concrete': [0.404, 0.368, 0.329], 'wall.oak': [0.279, 0.193, 0.124], 'wall.plaster-white': [0.271, 0.246, 0.197], 'wall.stone': [0.441, 0.34, 0.194], 'wall.walnut': [0.255, 0.143, 0.082] };
const MODELS = ['plant.floor-tall', 'plant.floor-02', 'plant.table', 'decor.books', 'decor.vase-ceramic', 'decor.vase-tall', 'light.pendant-modern', 'sofa.two-seat'];
let kit: Kit | null = null, wait: Promise<Kit | null> | null = null;
export const getKit = (): Kit | null => kit;
const keep = (t: THREE.Texture | null): THREE.Texture | null => { if (t) { t.userData.keep = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } return t; };
/** Lädt Materialfotos, Möbel und Umgebungen einmal je Sitzung. Fehlen die Dateien, bleibt die errechnete Darstellung. */
export function loadKit(): Promise<Kit | null> {
  return wait ??= (async () => {
    const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), k: Kit = { mats: {}, models: {}, sky: {} }, tl = new THREE.TextureLoader();
    const res = await Promise.allSettled([
      ...Object.entries(TILE).map(async ([id, tile]) => { const g = await gl.loadAsync(asset(`mat/${id}.glb`)); g.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.map) k.mats[id] = { map: keep(m.map)!, normal: keep(m.normalMap), rough: keep(m.roughnessMap), tile }; }); }),
      ...MODELS.map(async id => { const g = await gl.loadAsync(asset(`moebel/${id}.glb`)); g.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.userData.shared = true; const mt = m.material as THREE.MeshStandardMaterial; if (mt.map) mt.map.anisotropy = 8; if (mt.transparent || mt.alphaTest) { mt.transparent = false; mt.alphaTest = 0.4; mt.side = THREE.DoubleSide; } }); k.models[id] = g.scene; }),
      ...['tag', 'abend', 'nacht'].map(async id => { const t = await tl.loadAsync(asset(`umgebung/${id}.webp`)); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.userData.keep = true; k.sky[id] = t; }),
    ]);
    /* Einzelne fehlende Dateien stören nicht; ohne Materialfotos bleibt die errechnete Darstellung aktiv. */ if (res.some(r => r.status === 'rejected')) console.info('Einige 3D-Dateien fehlen, dort bleibt die einfache Darstellung aktiv.'); return kit = Object.keys(k.mats).length ? k : null;
  })();
}
/** Fotomaterial mit Maßstab in Metern. soll = gewünschte mittlere Farbe, plain = nur Struktur ohne Farbbild. */
export function photo(id: string, o: THREE.MeshStandardMaterialParameters & { fallback?: THREE.Texture | null; bump?: number; soll?: string; plain?: boolean } = {}): THREE.MeshStandardMaterial {
  const p = kit?.mats[id], { fallback, bump = 1, soll, plain, ...rest } = o; if (!p) return new THREE.MeshStandardMaterial({ map: fallback ?? null, ...rest, ...(kit && soll ? { color: soll } : {}) }); if (fallback) fallback.dispose();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...rest, map: plain ? null : p.map, normalMap: p.normal, roughnessMap: p.rough }); if (soll) { m.color.set(soll); if (!plain) { const [r, g, b] = MEAN[id]!; m.color.setRGB(m.color.r / r, m.color.g / g, m.color.b / b); } } m.normalScale.setScalar(bump); m.userData.tile = p.tile; return m;
}
/** Verteilt die Textur maßstäblich von allen Seiten auf ein Bauteil; die Maserung folgt der längsten Kante. */
export function project(g: THREE.BufferGeometry, m: THREE.Material, off = 0): THREE.BufferGeometry {
  const tile = m.userData.tile as number | undefined; if (!tile) return g; const p = g.attributes.position!, n = g.attributes.normal!, u = g.attributes.uv; if (!u) return g; g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3()), len = [s.x, s.y, s.z];
  for (let i = 0; i < p.count; i++) { const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], q = [p.getX(i), p.getY(i), p.getZ(i)], d = a[0]! > a[1]! && a[0]! > a[2]! ? 0 : a[1]! > a[2]! ? 1 : 2; let [e, f] = d === 0 ? [2, 1] : d === 1 ? [0, 2] : [0, 1]; if (len[e]! > len[f]!) [e, f] = [f, e]; u.setXY(i, q[e]! / tile + off, q[f]! / tile + off * 0.7); }
  u.needsUpdate = true; return g;
}

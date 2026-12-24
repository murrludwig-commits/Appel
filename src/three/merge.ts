import * as THREE from 'three';

/** Zwei Materialien mit genau gleichen Werten gelten als eines. Eigene Shader (etwa bemalbare Flächen) bleiben immer getrennt. */
function matKey(m: THREE.Material, seen: Map<THREE.Material, string>): string {
  let k = seen.get(m); if (k) return k; if ((m as THREE.ShaderMaterial).isShaderMaterial || Object.hasOwn(m, 'onBeforeCompile') || Object.hasOwn(m, 'customProgramCacheKey') || Object.keys(m.userData).length) k = m.uuid;
  else { const p: string[] = [m.type]; for (const [n, v] of Object.entries(m)) { if (['uuid', 'id', 'version', 'name', 'userData', 'type', '_listeners'].includes(n) || v === null || v === undefined) continue; const o = v as { isTexture?: boolean; uuid?: string; isColor?: boolean; getHexString?: () => string; r?: number; g?: number; b?: number; x?: number; y?: number }; p.push(n + ':' + (typeof v !== 'object' ? String(v) : o.isTexture ? o.uuid : o.isColor ? [o.r, o.g, o.b].map(c => c!.toFixed(4)).join() : Array.isArray(v) ? v.join() : o.x !== undefined ? `${o.x},${o.y}` : JSON.stringify(v))); } k = p.join('|'); }
  seen.set(m, k); return k;
}
/**
 * Fasst feste Teile mit gleichem Material zu einem Netz zusammen. Aus hunderten Zeichenaufrufen werden wenige Dutzend.
 * skip: Teile, die sich bewegen, anklickbar sind oder einzeln ausgeblendet werden.
 */
export function mergeStatic(root: THREE.Object3D, skip: (o: THREE.Object3D) => boolean = () => false): THREE.Mesh[] {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map<string, THREE.Mesh[]>(), keys = new Map<THREE.Material, string>(), walk = (o: THREE.Object3D): void => {
    if (o !== root && skip(o)) return; const m = o as THREE.Mesh; if (m.isMesh && m !== root && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !Array.isArray(m.material) && !m.children.length && m.geometry.attributes.position && !m.geometry.attributes.color && !m.geometry.attributes.uv1 && m.visible && !m.morphTargetInfluences?.length) { const k = `${matKey(m.material, keys)}|${m.castShadow}|${m.receiveShadow}|${m.renderOrder}|${!!m.userData.shared}`; (sets.get(k) ?? sets.set(k, []).get(k)!).push(m); } for (const c of [...o.children]) walk(c); }; walk(root);
  const out: THREE.Mesh[] = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const l of sets.values()) { if (l.length < 2) continue; let nv = 0, ni = 0; for (const m of l) { const g = m.geometry; nv += g.attributes.position!.count; ni += g.index ? g.index.count : g.attributes.position!.count; } if (nv > 400000) continue; const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const m of l) { const g = m.geometry, p = g.attributes.position!, n = g.attributes.normal, u = g.attributes.uv; M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); const flip = M.determinant() < 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (a + i) * 3); if (n) v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(Q, (a + i) * 3); if (u) { U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); } } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; I[b + i] = a + (g.index ? g.index.getX(j) : j); } a += p.count; b += c; m.removeFromParent(); if (!m.userData.shared) g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); const f = l[0]!, k = new THREE.Mesh(g, f.material); k.castShadow = f.castShadow; k.receiveShadow = f.receiveShadow; k.renderOrder = f.renderOrder; k.onBeforeRender = f.onBeforeRender; k.userData.shared = !!f.userData.shared; k.userData.merged = true; root.add(k); out.push(k); }
  return out;
}
/** Vereinfachter Zwilling eines Geräts für die geschlossene Ansicht: sieht gleich aus, braucht aber viel weniger Zeichenschritte. Das Original bleibt zum Zerlegen und Bemalen. */
export function twin(g: THREE.Object3D): THREE.Object3D {
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = [], c = g.clone(true); g.traverse(o => a.push(o)); c.traverse(o => b.push(o)); b.forEach((o, i) => { o.onBeforeRender = a[i]!.onBeforeRender; o.userData = { shared: true }; }); const pos = c.position.clone(), rot = c.rotation.clone(); mergeStatic(c); c.position.copy(pos); c.rotation.copy(rot); return c;
}
/** Gibt nur die zusammengefassten Netze frei; Materialien und Einzelteile gehören dem Original. */
export function dropTwin(o: THREE.Object3D): void { o.removeFromParent(); o.traverse(m => { if (m.userData.merged) (m as THREE.Mesh).geometry.dispose(); }); }
/** Merkt Kleinteile (Schrauben, Ringe, Fugen), die aus der Ferne niemand sieht. Sie werden dort nicht gezeichnet und werfen keinen Schatten. */
export function markMinor(root: THREE.Object3D, share = 0.94): void {
  const l: { m: THREE.Mesh; a: number }[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position!, I = m.geometry.index, n = I ? I.count : p.count, at = (i: number) => I ? I.getX(i) : i, step = 3 * Math.max(1, Math.floor(n / 9000)); let s = 0; for (let i = 0; i + 2 < n; i += step) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); s += b.cross(c).length(); } l.push({ m, a: s * step / 3 * ((m as THREE.InstancedMesh).count ?? 1) }); });
  l.sort((x, y) => y.a - x.a); const all = l.reduce((s, x) => s + x.a, 0); let sum = 0; for (const x of l) { const t = x.m.material as THREE.MeshStandardMaterial; if (sum > all * share && !t.emissiveMap && !t.map) { x.m.userData.minor = true; x.m.castShadow = false; } sum += x.a; }
}
/** Ersetzt Relief- und Glanzkarten durch feste Werte. Das spart auf Tablets und Handys gut ein Drittel der Rechenzeit pro Bild. */
export function flatten(root: THREE.Object3D): void { const seen = new Set<THREE.Material>(); root.traverse(o => { const k = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!k?.isMeshStandardMaterial || seen.has(k)) return; seen.add(k); if (k.roughnessMap) { k.roughness = Math.min(1, k.roughness * 0.75); k.roughnessMap = null; } k.normalMap = k.bumpMap = k.metalnessMap = k.aoMap = null; k.needsUpdate = true; }); }
/** Nimmt teuren Materialien auf schwächeren Geräten die aufwendigen Schichten. */
export function cheapen(root: THREE.Object3D): void { root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (!m?.isMeshPhysicalMaterial) return; m.clearcoat = 0; m.iridescence = 0; m.sheen = 0; m.transmission = 0; }); }

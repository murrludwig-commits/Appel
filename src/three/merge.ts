import * as THREE from 'three';

/**
 * Fasst feste Teile mit gleichem Material zu einem Netz zusammen. Aus hunderten Zeichenaufrufen werden wenige Dutzend.
 * skip: Teile, die sich bewegen, anklickbar sind oder einzeln ausgeblendet werden.
 */
export function mergeStatic(root: THREE.Object3D, skip: (o: THREE.Object3D) => boolean = () => false): THREE.Mesh[] {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map<string, THREE.Mesh[]>(), walk = (o: THREE.Object3D): void => {
    if (o !== root && skip(o)) return; const m = o as THREE.Mesh; if (m.isMesh && m !== root && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !Array.isArray(m.material) && !m.children.length && m.geometry.attributes.position && !m.geometry.attributes.color && !m.geometry.attributes.uv1 && m.visible && !m.morphTargetInfluences?.length) { const k = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}|${m.renderOrder}|${!!m.userData.shared}`; (sets.get(k) ?? sets.set(k, []).get(k)!).push(m); } for (const c of [...o.children]) walk(c); }; walk(root);
  const out: THREE.Mesh[] = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const l of sets.values()) { if (l.length < 2) continue; let nv = 0, ni = 0; for (const m of l) { const g = m.geometry; nv += g.attributes.position!.count; ni += g.index ? g.index.count : g.attributes.position!.count; } if (nv > 400000) continue; const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const m of l) { const g = m.geometry, p = g.attributes.position!, n = g.attributes.normal, u = g.attributes.uv; M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); const flip = M.determinant() < 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (a + i) * 3); if (n) v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(Q, (a + i) * 3); if (u) { U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); } } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; I[b + i] = a + (g.index ? g.index.getX(j) : j); } a += p.count; b += c; m.removeFromParent(); if (!m.userData.shared) g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); const f = l[0]!, k = new THREE.Mesh(g, f.material); k.castShadow = f.castShadow; k.receiveShadow = f.receiveShadow; k.renderOrder = f.renderOrder; k.onBeforeRender = f.onBeforeRender; k.userData.shared = !!f.userData.shared; k.userData.merged = true; root.add(k); out.push(k); }
  return out;
}
/** Nimmt teuren Materialien auf schwächeren Geräten die aufwendigen Schichten. */
export function cheapen(root: THREE.Object3D): void { root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (!m?.isMeshPhysicalMaterial) return; m.clearcoat = 0; m.iridescence = 0; m.sheen = 0; m.transmission = 0; }); }

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Human, Pose } from './people.ts';
import { asset } from './assets.ts';

/**
 * Menschen aus vorbereiteten Modellen (scripts/assets/people.py). Alle Knochen haben in der Ruhelage keine Drehung,
 * deshalb lassen sich die Gelenke direkt um die Körperachsen drehen: x = Seite, y = oben, z = Blickrichtung.
 */
export const CUSTOMERS = ['anna', 'ben', 'mei', 'kofi', 'clara', 'daniel', 'yuki', 'amara', 'peter', 'ingrid', 'jonas', 'sofia', 'hiro', 'nia'] as const;
const OLD = new Set(['peter', 'ingrid']);
const cache = new Map<string, GLTF | null>(), wait = new Map<string, Promise<GLTF | null>>();
/** Lädt eine Figur einmal; schlägt das fehl (etwa ohne Dateizugriff), bleibt die einfache Figur im Einsatz. */
export const avatarReady = (id: string): boolean => cache.has(id);
export function loadAvatar(id: string): Promise<GLTF | null> {
  let p = wait.get(id); if (!p) { p = new GLTFLoader().loadAsync(asset(`people/${id}.glb`)).then(g => { g.scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; m.frustumCulled = false; m.userData.shared = true; prepare(m.material as THREE.MeshStandardMaterial); }); cache.set(id, g); return g; }, () => { cache.set(id, null); return null; }); wait.set(id, p); } return p;
}
function prepare(m: THREE.MeshStandardMaterial): void {
  if (m.map) m.map.anisotropy = 8;
  if (m.name === 'haut') { /* Licht scheint an Ohren, Nase und Schattenkanten rötlich durch die Haut. */ m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float sss = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * vec3(.55,.16,.09) * sss * .35; float lum = dot(outgoingLight, vec3(.3,.6,.1)); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.12,.95,.9), smoothstep(.35,.02,lum));\n#include <opaque_fragment>'); }; }
  if (m.name === 'augen') { m.roughness = 0.05; m.envMapIntensity = 1.6; }
  if (m.name === 'brauen' || m.name === 'wimpern') { m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; }
}
export const pick = (seed: number, age: number, staff: string): string => { const n = Math.abs(seed); if (staff) return n % 2 ? 'staff_f' : 'staff_m'; const l = age > 58 ? CUSTOMERS.filter(c => OLD.has(c)) : CUSTOMERS.filter(c => !OLD.has(c)); return l[n % l.length]!; };

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), D = Math.PI / 180;
/* Gelenkwinkel des menschlichen Gangs in Grad über einen Doppelschritt (0 = Fersenkontakt), Stützstellen aus der Ganganalyse. */
const HIP = [30, 28, 20, 10, 1, -7, -10, -3, 13, 27, 33, 31], KNEE = [4, 16, 18, 11, 6, 7, 18, 42, 61, 52, 22, 4], ANKLE = [0, -5, 3, 7, 10, 11, -2, -17, -8, 0, 2, 0];
function curve(a: readonly number[], t: number): number { const n = a.length, x = ((t % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i, p = a[(i + n - 1) % n]!, q = a[i % n]!, r = a[(i + 1) % n]!, s = a[(i + 2) % n]!; return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); }

export function makeAvatar(id: string, seed: number, staff: string, shadows: boolean): Human | null {
  const g = cache.get(id); if (!g) return null; const body = clone(g.scene) as THREE.Group, root = new THREE.Group(); root.add(body); const B: Record<string, THREE.Bone> = {}, faces: THREE.Mesh[] = [], own: THREE.Material[] = []; 
  body.traverse(o => { if ((o as THREE.Bone).isBone) B[o.name] = o as THREE.Bone; const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; m.castShadow = shadows && !/brauen|wimpern|augen/.test(m.name); m.receiveShadow = true; m.frustumCulled = false; m.userData.shared = true; if (m.morphTargetInfluences?.length) faces.push(m); const mt = m.material as THREE.MeshStandardMaterial; if (mt.name === 'kleidung') { const c = mt.clone(); if (staff) c.color.set(staff); else { const h = ((seed * 37) % 100) / 100; c.color.setHSL(h, 0.18, 0.88); } m.material = c; own.push(c); } });
  const P0: Record<string, THREE.Vector3> = {}; for (const [k, b] of Object.entries(B)) P0[k] = b.position.clone();
  /* Armrichtung in der Ruhelage bestimmt, wie weit der Arm zum Körper gedreht werden muss. */
  const arm = (s: 'L' | 'R') => { const u = P0['fore' + s]!.clone().normalize(), f = P0['hand' + s]!.clone().normalize(), sg = s === 'L' ? 1 : -1; return { u, f, sg, down: new THREE.Quaternion().setFromUnitVectors(u, new THREE.Vector3(sg * 0.07, -1, 0).normalize()), straight: new THREE.Quaternion().setFromUnitVectors(f, u) }; }; const aL = arm('L'), aR = arm('R');
  /* Beine stehen in der Ruhelage gespreizt und werden senkrecht gestellt. */ const upright = (s: 'L' | 'R') => { const u = P0['shin' + s]!.clone().add(P0['foot' + s]!).normalize(), sg = Math.sign(u.x) || 1; return { a: Math.asin(THREE.MathUtils.clamp(u.x, -1, 1)) - sg * 0.035, sg }; }; const LL = upright('L'), LR = upright('R');
  const size = 0.965 + ((seed * 13) % 70) / 1000; root.scale.setScalar(size); const box = new THREE.Box3().setFromObject(body); const height = box.max.y * size; 
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.152, 0.008), new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.15, metalness: 0.4 })); phone.visible = false; phone.position.set(-0.02, -0.075, 0.035); B.handR!.add(phone); own.push(phone.material as THREE.Material);
  const off = (seed % 97) * 0.37; let blink = 2 + (seed % 5), smile = 0, reach = 0, lookX = 0, gy = 0, last = 0, w = 0;
  const rot = (b: string, x: number, y: number, z: number) => { const o = B[b]; if (o) o.quaternion.setFromAxisAngle(Y, y).multiply(q1.setFromAxisAngle(X, x)).multiply(q2.setFromAxisAngle(Z, z)); };
  const setArm = (a: typeof aL, s: 'L' | 'R', swing: number, out: number, elbow: number, twist: number) => { const U = B['arm' + s]!, F = B['fore' + s]!; U.quaternion.setFromAxisAngle(X, -swing).multiply(q1.setFromAxisAngle(Z, a.sg * out)).multiply(q2.setFromAxisAngle(Y, a.sg * twist)).multiply(a.down); /* Ellenbogenachse: Seite des Körpers, in das Oberarmsystem zurückgedreht */ v1.copy(X).applyQuaternion(q1.copy(a.down).invert()); F.quaternion.setFromAxisAngle(v1, -elbow).multiply(q2.setFromAxisAngle(a.u, -a.sg * 0.5)).multiply(a.straight); B['hand' + s]!.quaternion.setFromAxisAngle(a.f, -a.sg * 0.7); B['fing' + s]!.quaternion.setFromAxisAngle(v1.copy(a.f).cross(Z).normalize(), a.sg * 0.0 + 0.35); };
  const h: Human = {
    root, height, walk: off, dispose() { for (const m of own) m.dispose(); phone.geometry.dispose(); body.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) m.skeleton.dispose(); }); },
    set(p: Pose) {
      const t = p.t + off, dt = Math.min(0.1, Math.max(0, p.t - last)); last = p.t; const k = Math.min(1, dt * 6), run = Math.min(1, p.speed / 0.55); w += (run - w) * k; reach += ((p.reach ?? 0) - reach) * Math.min(1, dt * 3.2); smile += (((p.mood ?? 0.5) > 0.6 ? ((p.mood ?? 0.5) - 0.45) * 1.6 : 0) - smile) * k; lookX += ((p.look ?? 0) - lookX) * Math.min(1, dt * 3);
      const c = this.walk / (Math.PI * 2), breathe = Math.sin(t * 1.7), sway = Math.sin(t * 0.43), idle = 1 - w;
      const st = 0.55 + 0.45 * Math.min(1, p.speed / 1.2), leg = (s: 'L' | 'R', u: number, sg: number) => { const hp = curve(HIP, u) * D * st, kn = curve(KNEE, u) * D * (0.35 + 0.65 * st), an = curve(ANKLE, u) * D; const tilt = -(s === 'L' ? LL.a : LR.a); B['leg' + s]!.quaternion.setFromAxisAngle(X, -(hp - 0.03) * w - 0.01 * idle).multiply(q1.setFromAxisAngle(Y, sg * 0.06)).multiply(q2.setFromAxisAngle(Z, tilt + (s === 'L' ? sway : -sway) * -0.006 * idle)); rot('shin' + s, kn * w + 0.02 * idle, 0, 0); rot('foot' + s, -an * w - 0.01 * idle, sg * 0.1, -tilt); rot('toe' + s, -Math.max(0, (curve(ANKLE, u) < -4 ? -curve(ANKLE, u) : 0)) * D * 1.2 * w, 0, 0); };
      leg('L', c, 1); leg('R', c + 0.5, -1); const cs = Math.cos(c * Math.PI * 2), c2 = Math.cos(c * Math.PI * 4);
      const r = B.root!; r.position.copy(P0.root!); r.position.y += (-0.022 - c2 * 0.014) * w - 0.004 * idle; r.position.x += Math.sin(c * Math.PI * 2) * 0.016 * w + sway * 0.012 * idle; rot('root', 0.03 * w, cs * 0.07 * w, Math.sin(c * Math.PI * 2) * 0.03 * w + sway * 0.012 * idle);
      const lean = reach * 0.13 + lookX * 0.16; rot('spine1', 0.01 * w + lean * 0.6 + breathe * 0.004, -cs * 0.05 * w + sway * 0.03 * idle, -sway * 0.012 * idle); rot('spine2', lean * 0.5 - breathe * 0.008, -cs * 0.07 * w, 0);
      gy = Math.sin(t * 0.31) * 0.22 + Math.sin(t * 0.83) * 0.08; rot('neck', lookX * 0.35 + (p.nod ? Math.max(0, Math.sin(t * 2.6)) * 0.08 : 0), gy * 0.4 * idle, 0); rot('head', lookX * 0.55 - lean * 0.4 + Math.sin(t * 0.9) * 0.02, gy * idle * (lookX > 0.1 ? 0.35 : 1) + cs * 0.03 * w, sway * 0.02);
      rot('clavL', 0, 0, breathe * 0.008); rot('clavR', 0, 0, -breathe * 0.008); const talk = p.nod ?? 0;
      setArm(aL, 'L', -cs * 0.36 * w * st + 0.04 + talk * (0.35 + Math.sin(t * 1.9) * 0.12), 0.03 * idle + talk * 0.1, 0.2 + (0.14 - cs * 0.12) * w + idle * 0.06 + talk * (1.05 + Math.sin(t * 2.3) * 0.2), 0); setArm(aR, 'R', cs * 0.36 * w * st + 0.04 + reach * (p.phone ? 0.42 : 0.72), 0.03 * idle, 0.2 + (0.14 + cs * 0.12) * w + idle * 0.06 + reach * (p.phone ? 1.35 : 0.62), 0); phone.visible = !!p.phone && reach > 0.2;
      blink -= dt; if (blink < -0.16) blink = 1.6 + ((Math.sin(t * 57.3) + 1) * 2.1); const bl = blink < 0 ? Math.sin(Math.min(1, -blink / 0.16) * Math.PI) : 0; for (const f of faces) { f.morphTargetInfluences![0] = 0.16 + smile * 0.8; f.morphTargetInfluences![1] = bl; } const ex = Math.sin(t * 0.7) * 0.12 + Math.sin(t * 2.9) * 0.03; rot('eyeL', lookX * 0.3, ex, 0); rot('eyeR', lookX * 0.3, ex, 0);
    },
  };
  return h;
}

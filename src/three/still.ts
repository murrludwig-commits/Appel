import * as THREE from 'three';
import { fsQuad, type Quad } from './quad.ts';

/** Mischt im Stillstand viele leicht versetzte Bilder mit wanderndem Licht. So entstehen weiche Schatten, abgedunkelte Fugen und saubere Kanten,
 *  ohne dass die Bewegung langsamer wird. Bricht jederzeit ab, sobald sich etwas ändert. */
export class Still {
  readonly n: number; k = 0; private a: THREE.WebGLRenderTarget | null = null; private b: THREE.WebGLRenderTarget | null = null; private add: Quad; private out: Quad; private r: THREE.WebGLRenderer; private ok: boolean;
  constructor(r: THREE.WebGLRenderer, n: number) {
    this.r = r; this.n = n; this.ok = n > 0 && !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.add = fsQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(min(c.rgb,vec3(6.)),c.a); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
    this.out = fsQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec4 c=texture2D(t,u)*k; float a=clamp(c.a,0.,1.); gl_FragColor=vec4(c.rgb/max(a,1e-3),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.; gl_FragColor=vec4(clamp(gl_FragColor.rgb,0.,1.)*a,a); }', blending: THREE.NoBlending, depthTest: false, depthWrite: false }));
  }
  get done(): boolean { return !this.ok || this.k >= this.n; }
  reset(): void { this.k = 0; }
  /** Ein weiteres Teilbild. light stellt das Licht für diese Stichprobe ein. */
  step(sc: THREE.Scene, cam: THREE.PerspectiveCamera, light: (i: number, n: number) => void): void {
    const r = this.r, s = r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(1, s.x), h = Math.max(1, s.y), o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    if (!this.a || this.a.width !== w || this.a.height !== h) { this.a?.dispose(); this.b?.dispose(); this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); this.k = 0; }
    const i = this.k, e = cam.projectionMatrix.elements, x = e[8]!, y = e[9]!; e[8] = x + (halton(i + 1, 2) - 0.5) * 2 / w; e[9] = y + (halton(i + 1, 3) - 0.5) * 2 / h; light(i, this.n); const auto = r.autoClear; r.autoClear = true;
    r.setRenderTarget(this.a); r.render(sc, cam); e[8] = x; e[9] = y; r.setRenderTarget(this.b); if (!i) r.clear(); r.autoClear = false; this.add.mat.uniforms.t!.value = this.a.texture; this.add.draw(r); r.setRenderTarget(null); r.autoClear = auto; this.k++;
  }
  show(): void { if (!this.b || !this.k) return; this.out.mat.uniforms.t!.value = this.b.texture; this.out.mat.uniforms.k!.value = 1 / this.k; this.r.setRenderTarget(null); this.out.draw(this.r); }
  dispose(): void { this.a?.dispose(); this.b?.dispose(); this.add.dispose(); this.out.dispose(); this.a = this.b = null; }
}
export const halton = (i: number, b: number): number => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
/** Schattenlicht für die Stichproben: teils große Leuchte vorn oben, teils Licht aus der ganzen Kuppel (dunkelt Fugen und Unterseiten ab). */
export class StillLight {
  static readonly ENV = 0.82; private key: THREE.DirectionalLight; private home: THREE.Vector3; private power: number; private up = new THREE.Vector3(); private side = new THREE.Vector3();
  constructor(key: THREE.DirectionalLight) { this.key = key; this.home = key.position.clone(); this.power = key.intensity; }
  /** Nach einer Größenänderung neu merken */ keep(): void { this.home.copy(this.key.position); this.power = this.key.intensity; }
  sample(i: number): void { const k = this.key, L = this.home.length(), soft = i % 5 < 2, m = Math.floor(i / 5) * (soft ? 2 : 3) + (soft ? i % 5 : i % 5 - 2) + 1, a = halton(m, 2), b = halton(m, 3); if (soft) { const d = this.home.clone().normalize(); this.side.set(0, 1, 0).cross(d).normalize(); this.up.copy(d).cross(this.side); const q = Math.sqrt(a) * 0.34, t = b * 6.2832; k.position.copy(d).addScaledVector(this.side, Math.cos(t) * q).addScaledVector(this.up, Math.sin(t) * q).setLength(L); k.intensity = this.power * 2.5; } else { const t = b * 6.2832, y = 0.42 + 0.58 * Math.sqrt(a), q = Math.sqrt(Math.max(0, 1 - y * y)); k.position.set(Math.cos(t) * q, y, Math.sin(t) * q).multiplyScalar(L); k.intensity = 1.9; } }
  rest(): void { this.key.position.copy(this.home); this.key.intensity = this.power; }
}

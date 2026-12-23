import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';

const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
/* Umgebungsverdeckung allein aus der Tiefe: Ecken, Fugen und Auflageflächen werden dunkler, wie es echtes Streulicht erzeugt. */
const AO = `varying vec2 u; uniform sampler2D d; uniform mat4 ip; uniform vec2 px; uniform float s; uniform float rad;
vec3 P(vec2 q){ vec4 v=ip*vec4(q*2.-1.,texture2D(d,q).x*2.-1.,1.); return v.xyz/v.w; }
void main(){ vec3 p=P(u); if(texture2D(d,u).x>=.9999||-p.z>30.){ gl_FragColor=vec4(1.,30.,0.,1.); return; }
 vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 float g=fract(52.9829189*fract(dot(floor(u/px),vec2(.06711056,.00583715))))*6.2832, R=clamp(rad*s/-p.z,4.*px.y,.22), o=0.;
 for(int i=0;i<N;i++){ float f=(float(i)+.5)/float(N), a=g+float(i)*2.39996; vec2 q=u+vec2(cos(a)*px.x/px.y,sin(a))*R*f*sqrt(f)*1.2; vec3 v=P(q)-p; float L2=dot(v,v); float c=max(0.,dot(v,n)-.004-.0015*-p.z)/sqrt(L2+1e-4); o+=c*(1.-smoothstep(rad*rad*.25,rad*rad*1.4,L2)); }
 gl_FragColor=vec4(clamp(1.-1.75*o/float(N),0.,1.),-p.z,0.,1.); }`;
const MIX = `varying vec2 u; uniform sampler2D c; uniform sampler2D a; uniform vec2 px; uniform float k;
void main(){ vec4 q=texture2D(a,u); float s=q.x,w=1.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ if(x==0&&y==0)continue; vec4 t=texture2D(a,u+vec2(x,y)*px); float g=exp(-float(x*x+y*y)*.16)*exp(-abs(t.y-q.y)*14./(1.+q.y*.4)); s+=t.x*g; w+=g; } float o=s/w; o=mix(1.,o,k); vec4 C=texture2D(c,u); float L=dot(C.rgb,vec3(.3,.6,.1)); o=mix(o,1.,smoothstep(1.2,3.,L)); vec3 al=clamp(C.rgb,0.,.9); vec3 m=max(vec3(o),((o*(2.0404*al-.3324)+(-4.7951*al+.6417))*o+(2.7552*al+.6903))*o); gl_FragColor=vec4(C.rgb*m,C.a); }`;

/** Zeichnet die Szene samt Tiefe und legt die weichgezeichnete Umgebungsverdeckung darüber. */
export class ScenePass extends Pass {
  private rt: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private m1: THREE.ShaderMaterial; private m2: THREE.ShaderMaterial; private q = new FullScreenQuad(); private sc: THREE.Scene; private cam: THREE.PerspectiveCamera;
  constructor(sc: THREE.Scene, cam: THREE.PerspectiveCamera, samples: number, steps: number) {
    super(); this.sc = sc; this.cam = cam; this.needsSwap = true; const depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthTexture }); this.ao = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.m1 = new THREE.ShaderMaterial({ defines: { N: steps }, vertexShader: VS, fragmentShader: AO, uniforms: { d: { value: depthTexture }, ip: { value: cam.projectionMatrixInverse }, px: { value: new THREE.Vector2() }, s: { value: 1 }, rad: { value: 0.55 } }, depthTest: false, depthWrite: false });
    this.m2 = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: MIX, uniforms: { c: { value: this.rt.texture }, a: { value: this.ao.texture }, px: { value: new THREE.Vector2() }, k: { value: 0.92 } }, depthTest: false, depthWrite: false });
  }
  override setSize(w: number, h: number): void { this.rt.setSize(w, h); const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.ao.setSize(a, b); this.m1.uniforms.px!.value.set(1 / a, 1 / b); this.m2.uniforms.px!.value.set(1 / a, 1 / b); }
  override render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget): void {
    r.setRenderTarget(this.rt); r.render(this.sc, this.cam); this.m1.uniforms.s!.value = this.cam.projectionMatrix.elements[5]! / 2; this.q.material = this.m1; r.setRenderTarget(this.ao); this.q.render(r); this.q.material = this.m2; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r);
  }
  override dispose(): void { this.rt.depthTexture?.dispose(); this.rt.dispose(); this.ao.dispose(); this.m1.dispose(); this.m2.dispose(); this.q.dispose(); }
}

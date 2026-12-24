/** Oberflächen im Shader: Maserung, Muster, Verlauf und Gravur. Alles wird aus der Lage im Gerät (Millimeter) berechnet, darum passt es auf jede Form. */
export const SKIN_HEAD = `
uniform sampler2D uArt; uniform sampler2D uCut; uniform vec3 uBox; uniform float uAx; uniform vec4 uPat; uniform vec3 uF0; uniform vec3 uF1; uniform vec3 uF2; uniform vec4 uFb;
varying vec3 vArtP; varying vec3 vArtN; float artA=0.; vec4 skCut=vec4(0.); vec3 skGlow=vec3(0.); vec3 skP, skN;
float skR(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float skV(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(skR(i),skR(i+vec2(1,0)),f.x),mix(skR(i+vec2(0,1)),skR(i+vec2(1,1)),f.x),f.y); }
float skF(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*skV(p); p=p*2.03+17.1; a*=.5; } return s; }
float skC(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y), o=vec2(skR(i+g),skR(i+g+31.7)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return b-a; }
vec2 skU(){ vec3 a=abs(skN); return a.z>.5?skP.xy:a.x>a.y?skP.zy:skP.xz; }
float skPat(vec2 u){ float s=uPat.x;
#if SK_PAT==1
  return smoothstep(.2,.8,abs(fract(u.x/s)-.5)*2.);
#elif SK_PAT==2
  return .5+.5*sin(6.2832*(u.y/s+.35*sin(u.x/s*2.1)));
#elif SK_PAT==3
  vec2 v=u/s, r=vec2(1.,1.732), k=r*.5, a=mod(v,r)-k, b=mod(v-k,r)-k, g=abs(dot(a,a)<dot(b,b)?a:b); return 1.-smoothstep(.37,.47,max(dot(g,vec2(.5,.866)),g.x));
#elif SK_PAT==4
  vec2 v=u/s, r=vec2(1.,1.732), k=r*.5, a=mod(v,r)-k, b=mod(v-k,r)-k; float d=min(length(a),length(b)); return sqrt(max(0.,1.-d*d*9.));
#elif SK_PAT==5
  vec2 q=vec2(u.x+u.y,u.x-u.y)/s*.707; return 1.-max(abs(fract(q.x)-.5),abs(fract(q.y)-.5))*2.;
#elif SK_PAT==6
  return .5+.5*cos(6.2832*length(u-uBox.xy)/s);
#elif SK_PAT==7
  return .5+.5*sin(6.2832*(u.y/s+1.6*skF(u/s*.22)));
#else
  return 0.;
#endif
}
float skRow(vec2 u){ return u.x*.17+skF(u*vec2(.09,.012))*4.; }
float skGrain(vec2 u){
#if SK_MAT==1
  return .05*skV(u*vec2(5.,.3));
#elif SK_MAT==2
  return .16*smoothstep(0.,.32,skC(u*.62));
#elif SK_MAT==4
  return .06*abs(sin(u.x*1.43))*abs(sin(u.y*1.43));
#elif SK_MAT==5
  return .2*smoothstep(.04,.3,skC(u*.45));
#elif SK_MAT==6
  return .1*skF(u*.9)-.16*smoothstep(.79,.86,skV(u*.8));
#elif SK_MAT==7
  return .55*skF(u*vec2(.09,.16))+.12*skF(u*.8);
#else
  return 0.;
#endif
}
vec2 skQ(vec2 p){ vec2 q=(p-uBox.xy)/uBox.z+.5; return vec2(q.x*.5+(skN.z<0.?.5:0.),q.y); }
bool skIn(vec2 p){ vec2 q=(p-uBox.xy)/uBox.z+.5; return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&abs(skN.z)>.3; }
float skH(vec2 u, float keep, float fine){ return uPat.y*keep*uPat.z*skPat(u)+skGrain(u)*fine; }
`;
export const SKIN_COLOR = `
{ skP=uAx>.5?vArtP.zyx:vArtP; skN=normalize(uAx>.5?vArtN.zyx:vArtN); vec2 u=skU();
#ifdef SK_FADE
  { vec2 f=(skP.xy-uFb.xy)/uFb.zw; float t=SK_FADE==0?.5-f.y:SK_FADE==1?.5-f.x*sign(-skN.z+.001):SK_FADE==2?.5-(f.y+f.x)*.5:length(f)*1.3; t=clamp(t,0.,1.); diffuseColor.rgb=t<.5?mix(uF0,uF1,smoothstep(0.,1.,t*2.)):mix(uF1,uF2,smoothstep(0.,1.,t*2.-1.)); }
#endif
  float far=1.-smoothstep(.5,2.2,length(fwidth(u)));
#if SK_MAT==1
  { float r=skRow(u), k=fract(r); k=smoothstep(0.,.75,k)*(1.-smoothstep(.82,1.,k)); diffuseColor.rgb*=mix(.62,1.16,k)*mix(1.,.82+.34*skV(u*vec2(5.,.3)),far); }
#elif SK_MAT==2
  diffuseColor.rgb*=mix(.9,.68+.36*smoothstep(0.,.3,skC(u*.62)),far)*(.88+.24*skF(u*.07));
#elif SK_MAT==3
  { float n=skF(u*.028+skF(u*.05+3.)*1.5), v=pow(1.-abs(2.*n-1.),14.), w=pow(1.-abs(2.*skF(u*.07+9.+n*2.)-1.),18.)*.5; float l=dot(diffuseColor.rgb,vec3(.33)); vec3 c=l>.35?diffuseColor.rgb*vec3(.36,.37,.4):vec3(.78,.72,.6); diffuseColor.rgb=mix(diffuseColor.rgb*(.92+.14*skF(u*.02)),c,clamp(v+w,0.,.9)); }
#elif SK_MAT==4
  { vec2 k=floor(u/2.2); float t=mod(k.x+k.y,4.)<2.?1.:0.; vec2 g=fract(u/2.2); float s=t>.5?abs(g.y-.5):abs(g.x-.5); diffuseColor.rgb*=mix(1.,(t>.5?1.7:.7)*(1.25-s*1.1),far); }
#elif SK_MAT==5
  diffuseColor.rgb*=(.62+.5*skR(floor(u*.45+skV(u*.9)*.7)))*mix(1.,.7+.35*smoothstep(.02,.2,skC(u*.45)),far);
#elif SK_MAT==6
  diffuseColor.rgb*=(.78+.4*skF(u*.06))*mix(1.,.94+.12*skR(floor(u*9.)),far)*(1.-.4*smoothstep(.79,.86,skV(u*.8)));
#elif SK_MAT==7
  diffuseColor.rgb*=.6+.75*skF(u*vec2(.09,.16));
#endif
#if SK_PAT>0
  diffuseColor.rgb*=mix(1.,.7+.36*skPat(u),uPat.z*clamp(uPat.y*1.6,.25,1.)*(1.-smoothstep(.3,.7,length(fwidth(u))/uPat.x)));
#endif
  if(skIn(skP.xy)){ vec2 q=skQ(skP.xy); float e=smoothstep(.12,.4,abs(skN.z)); vec4 a=texture2D(uArt,q); artA=a.a*e;
#ifdef SK_CUT
    skCut=texture2D(uCut,q)*e; skGlow=a.rgb*skCut.b*1.7; diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.33))<.09?diffuseColor.rgb*2.4+.07:diffuseColor.rgb*.45,skCut.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.87,.89),skCut.g);
#endif
    diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb,artA); } }`;
export const SKIN_NORMAL = `
#if SK_PAT>0 || SK_MAT>0 || defined(SK_CUT)
{ vec2 u=skU(), ux=dFdx(u), uy=dFdy(u); float w=length(fwidth(u)), keep=1.-smoothstep(.3,.7,w/uPat.x), fine=1.-smoothstep(.35,1.3,w); float h=skH(u,keep,fine), hx=skH(u+ux,keep,fine)-h, hy=skH(u+uy,keep,fine)-h;
#ifdef SK_CUT
  if(skIn(skP.xy)){ float c=texture2D(uCut,skQ(skP.xy)).r; hx-=.32*(texture2D(uCut,skQ(skP.xy+dFdx(skP.xy))).r-c); hy-=.32*(texture2D(uCut,skQ(skP.xy+dFdy(skP.xy))).r-c); }
#endif
  float mm=length(dFdx(vViewPosition))/max(1e-9,length(dFdx(vArtP))); hx*=mm; hy*=mm; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; vec3 g=sign(dt)*(hx*r1+hy*r2); normal=normalize(abs(dt)*normal-g); }
#endif`;

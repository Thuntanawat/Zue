// The monument on the forecourt as real sculpture: two bronze figures, their table, a base of polished red granite, lamp stands and trays.
// A mesh of its own, not a painted surface: metal and stone mirror the picture that surrounds the place, and take the light of the hour.
import { LIT, lights } from './crowd.js';
const FLOOR = 13, PL = [-1.75, 5.05, -4.35, 5.30]; // polished black platform, in metres from the middle of the figures: front to back, side to side
const VS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in uint m;
uniform mat4 M; uniform vec3 camW,lo,at; uniform float sc,mir; out vec3 w,N,l; out vec4 k; flat out int mt;
void main(){ l=p*sc+lo; vec3 h=l,g=n; if(mir>.5){ h.z=-h.z; g.z=-g.z; } vec3 z=at+h; w=vec3(z.x,z.z,-z.y)-camW; N=vec3(g.x,g.z,-g.y); k=a; mt=int(m); gl_Position=M*vec4(w,1.); }`;
const FS = (O, mir) => `#version 300 es
precision highp float; precision highp int; ${LIT} ${O} uniform sampler2D EV,NZ; uniform vec4 nA; uniform vec3 gA,camW,at,fl; uniform vec4 fg,hr; ${mir ? 'uniform mat4 M;' : ''} // hr: by day, in the morning, snow, wet
in vec3 w,N,l; in vec4 k; flat in int mt; layout(location=0) out vec4 o;
const vec3 AL[14]=vec3[14](vec3(.058,.050,.047),vec3(.165,.050,.037),vec3(.013,.013,.014),vec3(.021,.021,.023),vec3(.085,.073,.066),vec3(.019,.0165,.0155),vec3(.021,.018,.017),vec3(.016,.015,.012),vec3(.26,.155,.028),vec3(.80,.31,.012),vec3(.80,.78,.64),vec3(.52,.028,.05),vec3(.26,.10,.05),vec3(.0125,.0125,.0135));
const vec3 SP[14]=vec3[14](vec3(.150,.131,.120),vec3(.050),vec3(.05),vec3(.055),vec3(.12,.105,.095),vec3(.12,.10,.088),vec3(.12,.10,.088),vec3(.07),vec3(.80,.55,.21),vec3(.03),vec3(.03),vec3(.03),vec3(.03),vec3(.047));
const float RO[14]=float[14](.52,.12,.08,.46,.55,.36,.38,.16,.30,.85,.8,.8,.9,.045);
float tri(vec3 q,vec3 n,float s){ vec3 b=abs(n); vec2 u=b.x>b.y&&b.x>b.z?q.yz:b.z>b.y?q.xz:q.xy; return texture(NZ,u*s).r; }
vec3 env(vec3 r,float rough){ vec2 q=vec2(fract(.5+(nA.w-atan(-r.z,r.x))/6.28318531),.5-asin(clamp(r.y,-1.,1.))/3.14159265); float W=log2(float(textureSize(EV,0).x)); vec3 e=pow(textureLod(EV,q,max(0.,W-mix(10.4,2.5,sqrt(rough)))).rgb*gA,vec3(2.2))*1.45; return fl.x>0.?mix(vec3(dot(e,vec3(.3,.5,.2))),e,.45)*.42:e; } // by night the glass round about is dark
float joint(vec2 q){ vec2 c=vec2(1.2,.9), d=abs(fract(q/c+vec2(.31,.17))-.5)*c, f=fwidth(q); vec2 e=c*.5-d; return max(1.-smoothstep(.0025,.0025+f.x*1.2+.001,e.x),1.-smoothstep(.0025,.0025+f.y*1.2+.001,e.y)); }
vec3 stoneFloor(vec3 q,out float j){ float g=texture(NZ,q.xy*3.7).r, h=texture(NZ,q.yx*9.1).r; j=joint(q.xy); return mix(AL[13]*(.75+.9*smoothstep(.55,.75,g)+.8*smoothstep(.62,.8,h)),vec3(.075,.073,.070),j*.62); }
float ggx(float a,float nh){ float d=nh*nh*(a-1.)+1.; return a/(3.14159265*d*d); }
vec3 shade(int i,vec3 n,vec3 v,vec3 q,vec4 k,out vec3 F){
  vec3 al=AL[i], f0=SP[i]; float ro=RO[i], ao=k.x, cv=k.w*2.-1.;
  if(i==0||i==5||i==6||i==4){ float t=tri(q,n,.31)*.6+tri(q,n,1.7)*.4, u=texture(NZ,vec2(q.x*.9+q.y*1.1,q.z*.13)).r; float worn=smoothstep(.06,.34,cv), deep=smoothstep(-.05,-.32,cv); al*=mix(vec3(.80,.86,.92),vec3(1.22,1.06,.95),smoothstep(.38,.62,t)); al*=1.-.35*deep; al+=vec3(.012,.016,.017)*smoothstep(.56,.70,u)*(1.-worn); f0*=.80+.38*smoothstep(.35,.65,t)+.50*worn-.40*deep; ro=clamp(ro+(.5-t)*.22-.09*worn+.12*deep,.16,.8); }
  else if(i==1){ float g=tri(q,n,4.1), h=tri(q+3.1,n,9.7), m=tri(q,n,.45); al*=.80+.5*m; al=mix(al,vec3(.018,.011,.011),smoothstep(.55,.66,g)*.9); al=mix(al,vec3(.34,.150,.115),smoothstep(.58,.72,h)*.8); ro=.07; }
  else if(i==2||i==7){ float g=tri(q,n,5.3); al*=.7+1.1*smoothstep(.58,.74,g); if(i==7){ vec2 c=q.xy-vec2(2.62,-.20); float a=atan(c.y,c.x), z=q.z-.225, b=smoothstep(.0,.004,z-.030)*smoothstep(.0,.004,.094-z)+smoothstep(.240,.246,z); float s=sin(a*12.)*sin(z*150.)+.55*sin(a*24.+z*90.); float d=b*smoothstep(.12,.32,s); al=mix(al,vec3(.30,.20,.05),d); f0=mix(f0,vec3(.72,.52,.20),d); ro=mix(ro,.34,d); } }
  else if(i==8){ vec2 c=q.xy-vec2(2.74,.40); float a=atan(c.y,c.x), s=sin(a*16.)*sin(q.z*170.); f0*=.72+.40*smoothstep(-.4,.6,s); al*=.8+.4*smoothstep(-.2,.5,s); }
  else if(i==3){ ro+=.10*(tri(q,n,.7)-.5); }
  else if(i==13){ float j; al=stoneFloor(q,j); ro=mix(.045,.5,j); f0*=1.-.7*j; }
  if(hr.w>0.){ float u=smoothstep(.3,.9,n.y)*hr.w; al*=1.-.35*hr.w; ro*=1.-.45*u; }
  float nv=max(dot(n,-v),1e-3), up=smoothstep(.42,.80,n.y); vec3 r=reflect(v,n), h=normalize(sunD-v); float nl=max(dot(n,sunD),0.), sun=hr.x*k.y+hr.y*k.z, a2=max(ro*ro*ro*ro,1e-5), nh=max(dot(n,h),0.); F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.)*(i==1?.42:1.); float so=clamp(pow(nv+ao,exp2(-16.*ro-1.))-1.+ao,0.,1.);
  vec3 E=irr(n)*.3183*1.22*mix(ao,1.,.10)+sunC*nl*sun; vec3 rr=normalize(mix(r,n,ro*ro*.55));
  vec3 x=al*E*(1.-F*.7)+env(rr,ro)*F*so*smoothstep(-.45,.12,rr.y)+sunC*sun*nl*min(ggx(a2,nh)*.25,6.)*F*1.6;
  if(fl.x>0.) for(int j=0;j<2;j++){ vec3 s=vec3(4.7,j==0?-2.7:2.7,.16)-q, d=vec3(s.x,s.z,-s.y); float L=length(d); d/=L; float t=(1.25-q.x)/max(s.x,.1), zc=q.z+s.z*t, sh=q.x>1.24?1.:smoothstep(2.40,2.72,zc); vec3 hh=normalize(d-v); float m=max(dot(n,d),0.)*sh/(1.+L*L*.045)*mix(ao,1.,.35); x+=fl*m*(al+F*min(ggx(max(a2,.004),max(dot(n,hh),0.))*.25,5.)); }
  if(hr.z>0.){ float t=texture(NZ,q.xy*.55).r*.6+texture(NZ,q.xy*2.3).r*.4, s=up*smoothstep(.38,.60,t+.16*ao)*hr.z*smoothstep(.15,.5,ao); if(i<9||i==13) x=mix(x,vec3(.80,.86,.95)*(irr(n)*.3183*1.25*mix(ao,1.,.35)+sunC*nl*sun*.9),s*(i==13?.55:.92)); }
  return x; }
vec3 out3(vec3 x,float d){ x=mix(fg.rgb,x,exp(-d*fg.w)); return pow(max(x/(1.+max(x-.8,0.)*.55),0.),vec3(.4545)); }
void main(){ vec3 n=normalize(N), v=normalize(w), F;
${mir ? ` float f=at.z-camW.y; if(w.y>f-.003) discard; vec3 X=w*(f/w.y); vec2 q=vec2(X.x+camW.x,-(X.z+camW.z))-at.xy; if(q.x<${PL[0]}||q.x>${PL[1]}||q.y<${PL[2]}||q.y>${PL[3]}) discard;
  vec4 c=M*vec4(X,1.); float dd=c.z/c.w*.5+.5; gl_FragDepth=clamp(dd-1.6e-4+1.2e-4*clamp(length(w-X)/9.,0.,1.),0.,1.);
  n.y=-n.y; vec3 vv=vec3(v.x,-v.y,v.z); if(dot(n,vv)>0.) n=-n; vec3 x=shade(mt,n,vv,l,k,F); float j; vec3 al=stoneFloor(vec3(q,0.),j); float fr=(.047+.75*pow(1.-max(-v.y,0.),5.))*(1.-.7*j); x=al*(irr(vec3(0.,1.,0.))*.3183*.8)+x*fr*1.15; o=fin(out3(x,length(X)));` : ` if(dot(n,v)>0.) n=normalize(n-1.02*dot(n,v)*v); vec3 x=shade(mt,n,v,l,k,F); o=fin(out3(x,length(w)));`} }`;
let X = null, ready = null, part = null, L = [], J = null, envId = null;
const ENVS = ['P15', 'P14', 'P16', 'P13', 'P12', 'P17', 'P28', 'P29'];
async function load() {
  const { gl, prog, json, bytes, vbo, OUTC } = X; J = await json('g/mon.json'); L = [];
  for (let i = 0; i < 2; i++) {
    const q = J.l[i], b = await bytes(`g/mon${i}.png`), v = q.v, t = q.t; let o = 0; const buf = new ArrayBuffer(v * 16), u8 = new Uint8Array(buf), u16 = new Uint16Array(buf);
    for (let a = 0; a < 3; a++) { let s = 0; for (let j = 0; j < v; j++) { s = (s + (b[o + j] << 8 | b[o + v + j])) & 65535; u16[j * 8 + a] = s; } o += 2 * v; }
    const col = (at, f = x => x) => { let s = 0; for (let j = 0; j < v; j++) { s = (s + b[o + j]) & 255; u8[j * 16 + at] = f(s); } o += v; }; for (let a = 0; a < 3; a++) col(8 + a, x => (x - 128) & 255); col(6); col(12); col(13); col(14); col(15);
    const ix = new Uint32Array(t * 3), n = t * 3; let hw = 0; for (let j = 0; j < n; j++) { const e = b[o + j] << 16 | b[o + n + j] << 8 | b[o + 2 * n + j], x = hw - e; ix[j] = x; if (x >= hw) hw = x + 1; }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vbo(u8)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_BYTE, 16, 6); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
    L.push({ va, n, f: q.f, lo: q.lo, sc: q.sc });
  }
  part = { a: prog(VS, FS(OUTC, false)), m: prog(VS, FS(OUTC, true)) };
}
export const mon = {
  init(x) { X = x; }, get ok() { return !!part; }, get at() { return J?.at; },
  /** nearer than about 120 m the model is fetched once ; until then the place stays empty */
  near(a, b) { if (!ready && Math.hypot(a - 71.3, b + .9) < 260) ready = load().catch(e => { console.warn('monument', e.message); }); return ready; },
  draw(D) { // after the ground and the trees, before people
    if (!part) return; const { gl, bind, W } = X, { M, cam, cy, ballIn, store, lit, stat } = D, at = J.at, d = Math.hypot(at[0] - cam.a, at[1] - cam.b); if (d > 420 || !ballIn(at[0] - cam.a, at[2] + 3 - cy, -(at[1] - cam.b), 6.5)) return;
    let e = envId && store.get(envId)?.ok ? envId : null; if (!e || d < 45) for (const i of ENVS) if (store.get(i)?.ok) { e = i; break; } envId = e; const id = e || D.main, s = lit(id); if (!s?.E || !s.sh) return; const nd = X.N[id], A = X.air, on = A.on, S = A.state, day = s.day;
    const uni = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.M, false, M); gl.uniform3f(u.camW, cam.a, cy, -cam.b); gl.uniform1f(u.eye, D.eye); gl.uniform1f(u.dim, D.dim); gl.uniform2f(u.vp, D.vw, D.vh); lights(u, { gl, s, n: nd, sh: s.sh }); gl.uniform3fv(u.at, at); bind(u.EV, s.E, 0); bind(u.NZ, X.grit(), 1); gl.uniform4f(u.nA, 0, 0, 0, nd.y); gl.uniform3fv(u.gA, day ? [1, 1, 1] : nd.g || [1, 1, 1]); gl.uniform3fv(u.fl, on && S.t === 2 ? [1.9, 1.52, 1.08] : [0, 0, 0]); gl.uniform4f(u.hr, !on ? 1 : S.t === 1 && S.q !== 1 ? 1 : 0, on && S.t === 0 && S.q !== 1 ? 1 : 0, on && S.f === 2 ? 1 : 0, S.q === 1 ? 1 : 0); gl.uniform4f(u.fg, ...(on ? A.light.fog : [.6, .66, .74, .0004])); return u; };
    const lod = d < (X.small ? 22 : 38) ? 0 : 1, dr = (u, q, f, n) => { gl.uniform3fv(u.lo, q.lo); gl.uniform1f(u.sc, q.sc); gl.bindVertexArray(q.va); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, f * 4); stat.f += n / 6; stat.d++; }, q = L[lod], up = cy > at[2] + .02 && d < 70; let u = uni(part.a); gl.uniform1f(u.mir, 0); dr(u, q, 0, q.n);
    if (up) { const m = L[1], c = m.f ? m.f[0] * 3 : m.n; gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); u = uni(part.m); gl.uniform1f(u.mir, 1); dr(u, m, 0, c); // the group stands on its head in the polished floor
      gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.ZERO); gl.colorMask(false, false, false, false); gl.depthFunc(gl.ALWAYS); u = uni(part.a); gl.uniform1f(u.mir, 0); if (q.f) dr(u, q, q.f[0] * 3, q.f[1] * 3); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); gl.disable(gl.STENCIL_TEST); }
    gl.bindVertexArray(null);
  }
};

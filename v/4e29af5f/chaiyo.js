// The mascot at the triangle of floor 6: painted fibreglass on a polished black base, a mesh of its own, sculpted after photographs of the place.
// Used with the permission of the administrator of AutoX (30 Dec 2026). Its shirt carries the plain name, not the logo.
import { LIT, lights } from './crowd.js';
const here = L => !!L?.zones?.includes('a'), AT = [62.6152, 76.663, 16.70], YAW = -161 * Math.PI / 180, BC = [-.067, .080], TALL = 1.76, WORD = 'เงินไชโย', PRINT = [-.088, .950, .205, .0536]; // print on the chest: left, top, width, height in metres
const VS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 a; layout(location=3) in uint m;
uniform mat4 M; uniform vec3 camW,lo,at; uniform float sc,mir; uniform vec2 ro; out vec3 w,N,l,ln; out vec2 k; flat out int mt;
void main(){ l=p*sc+lo; ln=n; vec2 d=l.xy-vec2(${BC[0]},${BC[1]}); vec3 h=vec3(d.x*ro.x-d.y*ro.y,d.x*ro.y+d.y*ro.x,l.z), g=vec3(n.x*ro.x-n.y*ro.y,n.x*ro.y+n.y*ro.x,n.z); if(mir>.5){ h.z=-h.z; g.z=-g.z; } vec3 z=at+h; w=vec3(z.x,z.z,-z.y)-camW; N=vec3(g.x,g.z,-g.y); k=a; mt=int(m); gl_Position=M*vec4(w,1.); }`;
const FS = (O, mir) => `#version 300 es
precision highp float; precision highp int; ${LIT} ${O} uniform sampler2D EV,NZ,TX; uniform vec4 nA; uniform vec3 gA,camW,at; ${mir ? 'uniform mat4 M;' : ''}
in vec3 w,N,l,ln; in vec2 k; flat in int mt; layout(location=0) out vec4 o;
// yellow white blue black hat scarf crimson sky pale pink teeth mouth tongue eye base
const vec3 AL[15]=vec3[15](vec3(.86,.615,.010),vec3(.80,.80,.775),vec3(.0055,.013,.225),vec3(.0085,.0085,.009),vec3(.172,.072,.014),vec3(.120,.082,.026),vec3(.285,.024,.075),vec3(.050,.170,.560),vec3(.74,.71,.62),vec3(.60,.180,.340),vec3(.83,.82,.78),vec3(.100,.012,.011),vec3(.60,.120,.140),vec3(.84,.84,.83),vec3(.006,.006,.0065));
const float RO[15]=float[15](.085,.12,.075,.070,.10,.80,.13,.13,.13,.13,.07,.25,.14,.05,.045);
float tri(vec3 q,vec3 n,float s){ vec3 b=abs(n); vec2 u=b.x>b.y&&b.x>b.z?q.yz:b.y>b.z?q.xz:q.xy; return texture(NZ,u*s).r; }
vec3 env(vec3 r,float rough){ vec2 q=vec2(fract(.5+(nA.w-atan(-r.z,r.x))/6.28318531),.5-asin(clamp(r.y,-1.,1.))/3.14159265); float W=log2(float(textureSize(EV,0).x)); vec3 c=textureLod(EV,q,max(0.,W-mix(10.6,3.,sqrt(rough)))).rgb; float hi=smoothstep(.86,1.,min(c.r,min(c.g,c.b))); return pow(c*gA,vec3(2.2))*1.45*(1.+hi*7.); } // lamps are far brighter than a picture can hold
float ggx(float a,float nh){ float d=nh*nh*(a-1.)+1.; return a/(3.14159265*d*d); }
vec3 bounce(float a,vec3 c){ vec3 p=2.0404*c-.3324,q=-4.7951*c+.6417,r=2.7552*c+.6903; return max(vec3(a),((a*p+q)*a+r)*a); }
vec3 shade(int i,vec3 n,vec3 v){
  vec3 al=AL[i]; float ro=RO[i], ao=k.x, f0=.045;
  if(i==1&&ln.x>.2){ vec2 u=vec2((l.y-(${PRINT[0]}))/${PRINT[2]},(${PRINT[1]}-l.z)/${PRINT[3]}); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) al=mix(al,vec3(.012,.016,.085),texture(TX,u).r); }
  if(i==5){ al=mix(al,vec3(.115,.185,.060),smoothstep(.992,.982,l.z+.004*sin(l.y*31.+l.x*17.))); al*=.86+.28*tri(l,ln,9.); f0=.03; }
  else n=normalize(n+(i==14?.0035:.011)*vec3(sin(l.y*27.+l.z*19.+1.),sin(l.z*23.+l.x*31.),sin(l.x*25.+l.y*17.+2.))); // laid up by hand: the shine runs a little uneven
  float nv=max(dot(n,-v),.05); vec3 r=reflect(v,n); float F=f0+(max(1.-ro,f0)-f0)*.74*pow(1.-nv,5.), so=clamp(pow(nv+ao,exp2(-16.*ro-1.))-1.+ao,0.,1.);
  vec3 E=irr(n)*.3183*1.24; float a2=max(ro*ro*ro*ro,1e-4), nh=max(dot(n,normalize(sunD-v)),0.), nl=max(dot(n,sunD),0.);
  vec3 x=al*E*bounce(ao,al)*(1.-F)+env(normalize(mix(r,n,ro*ro*.55)),ro)*F*so; return x+sunC*0.*nl*ggx(a2,nh); }
vec3 out3(vec3 x){ return pow(max(x/(1.+max(x-.8,0.)*.55),0.),vec3(.4545)); }
void main(){ vec3 n=normalize(N), v=normalize(w);
${mir ? ` float f=at.z-camW.y; if(w.y>f-.002) discard; vec3 X=w*(f/w.y); vec4 c=M*vec4(X,1.); float dd=c.z/c.w*.5+.5; gl_FragDepth=clamp(dd-5e-5+4.6e-5*clamp(length(w-X)/2.6,0.,1.),0.,1.);
  vec3 vv=vec3(v.x,-v.y,v.z); n.y=-n.y; if(dot(n,vv)>0.) n=-n; float g=clamp(.055+.80*pow(1.-max(-v.y,0.),4.),0.,.5)*(1.-.35*smoothstep(0.,1.8,f-w.y)); o=vec4(fin(out3(shade(mt,n,vv))).rgb*g,g);` : ` if(dot(n,v)>0.) n=normalize(n-1.02*dot(n,v)*v); o=fin(out3(shade(mt,n,v)));`} }`;
let X = null, ready = null, part = null, L = [], word = null, envs = null, envId = null;
async function load() {
  const { gl, prog, json, bytes, vbo, tex, OUTC } = X, [b, T] = await Promise.all([bytes('g/chaiyo.png'), json('data/type.json')]), h = b[0] << 8 | b[1], J = JSON.parse(new TextDecoder().decode(b.subarray(2, 2 + h))); L = [];
  for (const q of J) {
    const v = q.v, n = q.t * 3, u8 = new Uint8Array(v * 12), u16 = new Uint16Array(u8.buffer); let o = 2 + h + q.o;
    for (let a = 0; a < 3; a++) { let s = 0; for (let j = 0; j < v; j++) { const z = b[o + j] << 8 | b[o + v + j]; s = (s + ((z >> 1) ^ -(z & 1))) & 65535; u16[j * 6 + a] = s; } o += 2 * v; }
    const col = (at, f = x => x) => { let s = 0; for (let j = 0; j < v; j++) { s = (s + b[o + j]) & 255; u8[j * 12 + at] = f(s); } o += v; }; for (let a = 0; a < 3; a++) col(6 + a, x => (x - 128) & 255); col(9); col(10); col(11);
    const ix = new Uint16Array(v < 65536 ? n : 0), iy = ix.length ? ix : new Uint32Array(n); let hw = 0; for (let j = 0; j < n; j++) { const x = hw - (b[o + j] << 16 | b[o + n + j] << 8 | b[o + 2 * n + j]); iy[j] = x; if (x >= hw) hw = x + 1; }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vbo(u8)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_BYTE, 12, 9); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 12, 10);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, iy, gl.STATIC_DRAW); gl.bindVertexArray(null); L.push({ va, n, k: ix.length ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, lo: q.lo, sc: q.sc });
  }
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = T.w[WORD], w = 1024, hh = 256; c.width = w; c.height = hh; g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); const s = Math.min((w - 24) / (W[3] - W[1]), (hh - 12) / (W[4] - W[2])); g.fillStyle = '#fff'; g.setTransform(s, 0, 0, s, (w - s * (W[3] - W[1])) / 2 - W[1] * s, (hh - s * (W[4] - W[2])) / 2 - W[2] * s); for (let i = 0; i < W[5].length; i += 3) { g.save(); g.translate(W[5][i + 1], W[5][i + 2]); g.fill(new Path2D(T.g[W[5][i]])); g.restore(); }
  word = tex(gl.LINEAR, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  part = { a: prog(VS, FS(OUTC, false)), m: prog(VS, FS(OUTC, true)) };
}
export const chaiyo = {
  at: AT, init(x) { X = x; }, get ok() { return !!part; },
  /** fetched once, as soon as somebody stands on its floor */
  near(L) { if (!ready && here(L)) ready = load().catch(e => { console.warn('mascot', e.message); }); return ready; },
  /** how far a ray from the eye goes until it meets the figure or its base (upright cylinders are enough for a finger) ; Infinity if it passes */
  hit(L, o, d) {
    if (!here(L) || !part) return Infinity; let best = Infinity; for (const [r, z0, z1] of [[.478, 0, .212], [.27, .212, TALL]]) { const x = o[0] - AT[0], y = o[1] - AT[1], a = d[0] * d[0] + d[1] * d[1], b = x * d[0] + y * d[1], c = x * x + y * y - r * r, q = b * b - a * c; if (a < 1e-9) continue; if (q > 0) { const t = (-b - Math.sqrt(q)) / a, z = o[2] + d[2] * t - AT[2]; if (t > 0 && z > z0 && z < z1) best = Math.min(best, t); } const t = (AT[2] + z1 - o[2]) / d[2]; if (t > 0 && Math.hypot(x + d[0] * t, y + d[1] * t) < r) best = Math.min(best, t); } return best;
  },
  draw(D) {
    if (!part || !here(D.L)) return; const { gl, bind, N } = X, { M, cam, cy, ballIn, store, lit, stat } = D, d = Math.hypot(AT[0] - cam.a, AT[1] - cam.b); if (d > 70 || !ballIn(AT[0] - cam.a, AT[2] + .9 - cy, -(AT[1] - cam.b), 1.05)) return;
    envs ||= Object.keys(N).map(i => [Math.hypot(N[i].p[0] - AT[0], N[i].p[1] - AT[1]) + 9 * Math.abs(N[i].p[2] - AT[2] - 1.6), i]).filter(q => q[0] < 12).sort((a, b) => a[0] - b[0]).map(q => q[1]); let e = envs.find(i => store.get(i)?.ok); if (!e) e = envId && store.get(envId)?.ok ? envId : D.main; envId = e; const s = lit(e); if (!s?.E || !s.sh) return; const nd = N[e], day = s.day;
    const uni = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.M, false, M); gl.uniform3f(u.camW, cam.a, cy, -cam.b); gl.uniform1f(u.eye, D.eye); gl.uniform1f(u.dim, D.dim); gl.uniform2f(u.vp, D.vw, D.vh); lights(u, { gl, s, n: nd, sh: s.sh }); gl.uniform3fv(u.at, AT); gl.uniform2f(u.ro, Math.cos(YAW), Math.sin(YAW)); bind(u.EV, s.E, 0); bind(u.NZ, X.grit(), 1); bind(u.TX, word, 2); gl.uniform4f(u.nA, 0, 0, 0, nd.y); gl.uniform3fv(u.gA, day ? [1, 1, 1] : nd.g || [1, 1, 1]); return u; };
    const go = (u, q) => { gl.uniform3fv(u.lo, q.lo); gl.uniform1f(u.sc, q.sc); gl.bindVertexArray(q.va); gl.drawElements(gl.TRIANGLES, q.n, q.k, 0); stat.f += q.n / 6; stat.d++; }; let u = uni(part.a); gl.uniform1f(u.mir, 0); go(u, L[d < (X.small ? 9 : 14) ? 0 : 1]);
    if (cy > AT[2] + .05 && d < 16 && !(D.mir > .5)) { // (only while the floor has no mirror picture of its own) // it stands on its head in the polished floor: first which face lies in front, then its light
      u = uni(part.m); gl.uniform1f(u.mir, 1); gl.colorMask(false, false, false, false); go(u, L[1]); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); go(u, L[1]); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    } gl.bindVertexArray(null);
  }
};

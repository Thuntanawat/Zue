// Free walk: the measured 3D model of the site is drawn every frame and coloured by projecting the nearest photo-like
// 360 degree picture onto it; places that picture cannot see take the next picture or a baked surface colour.
// People are skinned avatars and cars are real meshes, both animated and lit by the picture around them.
import { crowd } from './crowd.js';
import { meet } from './meet.js';      // avatars of visitors, rooms, talking, things to carry
const $ = s => document.querySelector(s), PI = Math.PI, TAU = PI * 2, D2R = PI / 180, EYE = 1.62;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const cv = $('#gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' });
const LA = Math.log(.25), LZ = Math.log(3000), small = coarse && Math.min(screen.width, screen.height) < 900, dbgOn = location.search.includes('dbg');
let W, N, ready = false;

/* ---------- GPU programs ---------- */
const PROJ = `
uniform sampler2D P0,C0,P1,C1,P2,C2; uniform highp sampler2D D0,D1,D2; uniform vec4 n0,n1,n2; uniform vec3 g0,g1,g2,fw; uniform float tol,pxa,eb; float txs,vis;
const float LA=${LA.toFixed(6)}, LK=${(1 / (LZ - LA)).toFixed(6)};
float dec(vec3 t){ return (floor(t.r*255.+.5)*256.+floor(t.g*255.+.5))/65528.; }
vec2 eqr(vec3 n,float yaw){ return vec2(fract(.5+(yaw-atan(-n.z,n.x))/6.28318531),.5-asin(clamp(n.y,-1.,1.))/3.14159265); }
vec3 pic(sampler2D P,sampler2D C,vec2 u,float l){ float y=textureLod(P,u,l).r; vec2 c=textureLod(C,u,max(l-1.,0.)).rg-.50196; return clamp(vec3(y+1.402*c.y,y-.344136*c.x-.714136*c.y,y+1.772*c.x),0.,1.); }
float seen(highp sampler2D D,vec2 u,float lr,float far){
  ivec2 S=textureSize(D,0); vec2 q=u*vec2(S)-.5, f=fract(q); ivec2 i=ivec2(floor(q)); ivec2 x=ivec2((i.x+S.x)%S.x,(i.x+1)%S.x), y=clamp(ivec2(i.y,i.y+1),0,S.y-1);
  vec3 a=texelFetch(D,ivec2(x.x,y.x),0).rgb,b=texelFetch(D,ivec2(x.y,y.x),0).rgb,c=texelFetch(D,ivec2(x.x,y.y),0).rgb,d=texelFetch(D,ivec2(x.y,y.y),0).rgb;
  vec4 k=step(vec4(lr),vec4(dec(a),dec(b),dec(c),dec(d)))*mix(vec4(1.),vec4(a.b,b.b,c.b,d.b),far); return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y); }
// how unlike the view from here the view of a picture is: another direction, or fewer pixels on the surface. x cost, y direction and size for the look-up
vec4 cost(vec4 n,vec3 w,vec3 N,float rc,float cc){ vec3 d=w-n.xyz; float r=length(d); d/=r; float ci=tol>0.?1.:abs(dot(N,d)); return vec4(length(w/rc-d)*1.15+max(0.,.5*log2(r*r*(cc+.05)/(rc*rc*(ci+.05)))),r,ci,0.); }
vec4 take(sampler2D P,sampler2D C,highp sampler2D D,vec4 n,vec3 g,float f,vec4 k,vec3 w,float rc,float cc){
  if(f<=0.) return vec4(0.); vec2 u=eqr((w-n.xyz)/k.y,n.w); float s=seen(D,u,(log(max(k.y*(.985-tol*.05)-.05-tol,.2))-LA)*LK,smoothstep(.2,1.3,length(n.xyz))); vis=s; if(s<.002) return vec4(0.);
  float tw=6.2832/float(textureSize(P,0).x), q=log2((k.z+.05)/(cc+.05)), l=log2(max(rc*pxa/(k.y*tw),.001))+(q>0.?.5*q:-.38*q); s*=f*exp2(-6.*k.x); txs+=s*k.y*tw/max(k.z,.07); return vec4(pic(P,C,u,clamp(l-.3,0.,6.))*g*s,s); }
// behind a statue, a pole or a tree: walk along the same wall at the same height to both ends of the gap and blend what the picture shows there, so floor lines run on and no shape is left on it
bool open(highp sampler2D D,vec4 n,vec3 p,vec2 S,out vec2 q){ vec3 d=p-n.xyz; float r=length(d); q=eqr(d/r,n.w); vec3 t=texelFetch(D,ivec2(q*S),0).rgb; return t.b>.42&&abs(dec(t)-(log(r)-LA)*LK)<.004; }
vec4 beside(sampler2D P,sampler2D C,highp sampler2D D,vec4 n,vec3 g,vec4 k,vec3 w,vec3 N,float rc){ vec2 S=vec2(textureSize(D,0)), a, b, z; float x=0., y=0., st=k.y*${small ? '.042' : '.027'}; vec3 T=abs(N.y)<.8?normalize(vec3(N.z,0.,-N.x)):normalize(vec3(w.z-n.z,0.,n.x-w.x)); st/=max(.25,length(cross(T,(w-n.xyz)/k.y)));
  for(int i=1;i<=${small ? 8 : 14};i++){ float e=float(i)*st; if(x==0.&&open(D,n,w-T*e,S,z)) x=e; if(y==0.&&open(D,n,w+T*e,S,z)) y=e; if(x>0.&&y>0.) break; } if(x+y==0.) return vec4(0.);
  float h=st*.5; bool gx=x>0., gy=y>0.; for(int i=0;i<4;i++){ if(gx&&open(D,n,w-T*(x-h),S,z)) x-=h; if(gy&&open(D,n,w+T*(y-h),S,z)) y-=h; h*=.5; } open(D,n,w-T*x,S,a); open(D,n,w+T*y,S,b);
  float l=clamp(log2(rc*pxa/k.y*float(textureSize(P,0).x)/6.2832)+.6,0.,6.), m=gx&&gy?min(x,y):max(x,y); vec3 c=!gy?pic(P,C,a,l):!gx?pic(P,C,b,l):mix(pic(P,C,a,l),pic(P,C,b,l),x/(x+y)); return vec4(c*g,1.)*1.3*(1.-m/(st*${small ? '9.' : '15.'}))*exp2(-6.*k.x); }
vec3 photo(vec3 base,vec3 w,vec3 N){ txs=eb*.07; float rc=length(w),cc=tol>0.?1.:abs(dot(N,w/rc)),v0=1.,v1=1.,v2=1.; vec4 a=cost(n0,w,N,rc,cc),b=cost(n1,w,N,rc,cc),c=cost(n2,w,N,rc,cc); vec4 o=take(P0,C0,D0,n0,g0,fw.x,a,w,rc,cc); v0=vis; float lim=o.a*.006;
  if(fw.y*exp2(-6.*b.x)>lim){ o+=take(P1,C1,D1,n1,g1,fw.y,b,w,rc,cc); v1=vis; } if(fw.z*exp2(-6.*c.x)>lim){ o+=take(P2,C2,D2,n2,g2,fw.z,c,w,rc,cc); v2=vis; }
  if(tol==0.&&rc>18.){ float x=fw.x>.5?a.x:9.,y=fw.y>.5?b.x:9.,z=fw.z>.5?c.x:9.; if(x<=y&&x<=z){ if(v0<.6&&a.y>22.) o+=beside(P0,C0,D0,n0,g0,a,w,N,rc)*(1.-v0); } else if(y<=z){ if(v1<.6&&b.y>22.) o+=beside(P1,C1,D1,n1,g1,b,w,N,rc)*(1.-v1); } else if(v2<.6&&c.y>22.) o+=beside(P2,C2,D2,n2,g2,c,w,N,rc)*(1.-v2); }
  txs/=o.a+eb; return (o.rgb+base*eb)/(o.a+eb); }
vec3 face(vec3 w){ return normalize(cross(dFdx(w),dFdy(w))); }`;
const OUTC = `uniform float eye,dim; uniform vec2 vp; vec4 fin(vec3 c){ c=pow(max(c,0.),vec3(eye)); vec2 e=gl_FragCoord.xy/vp-.5; return vec4(c*(1.-dot(e,e)*.16)*dim,1.); }`;
const VS_W = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec4 c; uniform mat4 M; uniform vec3 sh; out vec3 w; out vec2 uv; out vec4 vc;
void main(){ w=p+sh; uv=t; vc=c; gl_Position=M*vec4(w,1.); }`;
const FS_W = `#version 300 es
precision highp float; precision highp int; ${PROJ} ${OUTC} uniform sampler2D AT,OR,NZ; uniform vec4 orx; uniform vec3 camW; in vec3 w; in vec2 uv; in vec4 vc; layout(location=0) out vec4 o;
void main(){ vec3 b; if(vc.a>.9) b=vc.rgb; else if(vc.a>.3){ vec2 q=vec2(w.x+camW.x,-camW.z-w.z); b=texture(OR,(q-orx.xy)*orx.zw).rgb; } else b=texture(AT,uv).rgb; vec3 n=face(w), c=photo(b,w,n); float rc=length(w), up=smoothstep(.7,.95,abs(n.y))*step(w.y,0.)+.3*smoothstep(.5,.2,abs(n.y))*step(w.y+camW.y,4.5);
 vec3 z=w+camW; vec2 q=abs(n.y)>.7?z.xz:abs(n.x)>abs(n.z)?z.zy:z.xy; float g=texture(NZ,q*.83).r*.62+texture(NZ,q.yx*2.31+.37).r*.38-.5; float k=up*clamp(log2(txs/(rc*pxa*1.6))*.3,0.,1.)*smoothstep(26.,9.,rc); float gr=clamp((c.g-max(c.r,c.b))*9.,0.,1.); c*=1.+g*k*(1.05+1.5*gr); o=fin(c); }`;
const VS_T = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 q; layout(location=2) in vec4 c; layout(location=3) in vec4 I; layout(location=4) in vec2 J; uniform mat4 M; uniform vec3 camW; uniform float grow,time; out vec3 w; out vec4 vc; out float lf; out vec3 e;
void main(){ lf=c.a; int k4=gl_VertexID&3; e=vec3(k4==0||k4==3?-1.:1.,k4<2?-1.:1.,float((gl_VertexID>>2)%97)); float g=c.a>.9?grow:1.; vec3 l=(q+(p-q)*g)*I.w; float s=sin(J.x),k=cos(J.x); vec3 r=vec3(l.x*k-l.y*s,l.x*s+l.y*k,l.z); vec3 z=r+I.xyz; if(c.a>.9){ float a=time*1.1+z.x*.35+z.y*.27, b=time*2.7+dot(q,vec3(5.1,3.7,4.3)); z+=vec3(sin(a)*.035+sin(b)*.012,cos(a*.8)*.03,sin(b*1.3)*.012)*clamp(l.z*.25,0.,1.6); } w=vec3(z.x,z.z,-z.y)-camW; vc=vec4(c.rgb,1.); gl_Position=M*vec4(w,1.); }`;
const FS_T = `#version 300 es
precision highp float; precision highp int; ${PROJ} ${OUTC} in vec3 w; in vec4 vc; in float lf; in vec3 e; layout(location=0) out vec4 o; uniform float ragged;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
void main(){ float fe=max(fwidth(e.x),fwidth(e.y)); float sh=1.; if(lf<.9&&lf>.5){ float y=abs(e.y); if(y>(1.-e.x*e.x)*(1.02-.22*e.x)) discard; sh=(.9+.2*fract(e.z*.37))*(1.-.2*smoothstep(.12,.03,y)); } if(lf>.9){ float k=1.-smoothstep(.14,.4,fe); vec2 q=e.xy*max(ragged,.6)+e.z*vec2(7.3,3.1); float n=nz(q*2.9)*.5+nz(q*6.9)*.5; float d=length(e.xy); if(ragged>0.&&k>.02&&n<(.2+.5*smoothstep(.45,1.3,d))*k) discard; float nr=ragged>0.?1.-smoothstep(.02,.085,fe):0.; if(nr>0.){ float b=0.; for(int i=0;i<2;i++){ vec2 g=q*4.6+float(i)*vec2(.5,.37), ci=floor(g), f=fract(g)-.5; float h=h2(ci+e.z+float(i)*9.), t=h*6.283, m=length(vec2(cos(t)*f.x-sin(t)*f.y,(sin(t)*f.x+cos(t)*f.y)*2.3)); if(m<.62){ b=(.84+.42*h2(ci*1.7+e.z))*(i==0?1.:.8)*(1.-.35*m); break; } } if(b==0.){ if(n<.5) { if(nr>.5) discard; } b=.55; } sh=mix(1.,b*1.12,nr); } } vec3 c=photo(vc.rgb,w,vec3(0.,1.,0.)); if(lf<.9&&lf>.5) c=mix(vc.rgb*clamp(dot(c,vec3(.33))/max(dot(vc.rgb,vec3(.33)),.02),.55,1.35),c,smoothstep(-.05,.03,c.g-max(c.r,c.b))); if(lf>.9&&smoothstep(.27,.42,dot(c,vec3(.333)))*smoothstep(.055,0.,c.g-max(c.r,c.b))>.5) discard; o=fin(c*sh); }`;
const VS_S = `#version 300 es
out vec2 q; void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(q,1.,1.); }`;
const FS_S = `#version 300 es
precision highp float; ${OUTC} uniform sampler2D SK; uniform mat3 R; uniform vec2 F; uniform float hot; in vec2 q; layout(location=0) out vec4 o; // one sky for every place: clouds do not jump from picture to picture
void main(){ vec3 d=normalize(R*vec3(q*F,-1.)); vec2 u=vec2(fract(.5-atan(-d.z,d.x)/6.28318531),clamp(1.-asin(clamp(d.y,0.,1.))/1.5707963,.001,.999)); o=fin(mix(textureLod(SK,u,0.).rgb,vec3(1.),hot)); }`;
const FS_G = `#version 300 es
precision highp float; precision highp int; ${PROJ} ${OUTC} uniform sampler2D EV; in vec3 w; in vec2 uv; in vec4 vc; layout(location=0) out vec4 o;
void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))), v=normalize(w); if(dot(n,v)>0.) n=-n; float c=-dot(n,v), f=.03+.6*pow(1.-c,4.); vec3 r=reflect(v,n); vec3 e=textureLod(EV,eqr(r,n0.w),2.).rgb*g0; o=vec4(fin(e).rgb*f,f*.55); }`;
const FS_V = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2DArray SD; uniform vec4 nn[10]; uniform float ly[10]; in vec3 w; in vec2 uv; in vec4 vc; layout(location=0) out vec4 o; layout(location=1) out vec4 q; // what the two nearest pictures miss here and each of eight others would show
float val(int i,vec3 N,float rc,float cc){ vec3 d=w-nn[i].xyz; float r=length(d); d/=r; float ci=abs(dot(N,d)), k=length(w/rc-d)*1.15+max(0.,.5*log2(r*r*(cc+.05)/(rc*rc*(ci+.05)))); vec2 t=texture(SD,vec3(.5+(nn[i].w-atan(-d.z,d.x))/6.28318531,.5-asin(clamp(d.y,-1.,1.))/3.14159265,ly[i])).rg; return step((log(max(r,.2))-(${LA.toFixed(6)}))*${(1 / (LZ - LA)).toFixed(6)},t.r+.007)*mix(1.,t.g,smoothstep(.2,1.3,length(nn[i].xyz)))*exp2(-1.2*k); }
void main(){ vec3 N=normalize(cross(dFdx(w),dFdy(w))); float rc=length(w),cc=abs(dot(N,w/rc)), a=max(.024,max(val(0,N,rc,cc),val(1,N,rc,cc))); o=vec4(val(2,N,rc,cc),val(3,N,rc,cc),val(4,N,rc,cc),val(5,N,rc,cc))-a; q=vec4(val(6,N,rc,cc),val(7,N,rc,cc),val(8,N,rc,cc),val(9,N,rc,cc))-a; }`;
const VS_B = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec2 t; uniform mat4 M; uniform vec3 camW; out vec2 uv; void main(){ uv=t; gl_Position=M*vec4(p-camW,1.); }`;
const FS_B = `#version 300 es
precision highp float; ${OUTC} uniform sampler2D T; in vec2 uv; layout(location=0) out vec4 o; void main(){ vec4 c=texture(T,uv); o=vec4(fin(c.rgb*.93).rgb*c.a,c.a); }`;
const VS_K = `#version 300 es
precision highp float; layout(location=0) in vec2 p; layout(location=1) in vec4 I; layout(location=2) in vec4 S; uniform mat4 M; uniform vec3 camW; out vec2 q; out float a,sq;
void main(){ q=p; a=S.w; sq=S.z; float s=sin(I.w),c=cos(I.w); vec2 l=p*S.xy; vec3 z=vec3(I.x+l.x*c-l.y*s,I.y+l.x*s+l.y*c,I.z); gl_Position=M*vec4(vec3(z.x,z.z,-z.y)-camW,1.); }`;
const FS_K = `#version 300 es
precision highp float; in vec2 q; in float a,sq; layout(location=0) out vec4 o; void main(){ float d; if(sq>.5){ vec2 e=max(abs(q)-vec2(.62,.5),0.)/vec2(.38,.5); d=length(e); } else d=length(q); float k=1.-smoothstep(0.,1.,d); o=vec4(0.,0.,0.,k*k*a); }`;
function prog(v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) + s.split('\n').slice(0, 3).join('|').slice(0, 200)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u };
}
let pW, pT, pS, pG, pC, pK, pV, pB;
function tex(filter, wrap = gl.CLAMP_TO_EDGE, min = filter) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
const bind = (u, t, i) => { if (u === undefined || u === null) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
function fill(t, bmp, fmt = gl.RGBA8, f = gl.RGBA) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, f, gl.UNSIGNED_BYTE, bmp); }

/* ---------- files ---------- */
const RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const packs = new Map(), KIND = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', json: 'application/json' };
async function grabFile(url) { let r; for (let i = 0; ; i++) { try { r = await fetch(url); if (r.ok) return await r.blob(); } catch (e) { if (i > 2) throw e; } if (i > 2) throw Error(url + ' ' + r?.status); await wait(400 * (i + 1)); } }
async function blob(url) { // small files travel together, several in one pack
  const k = W?.packs?.[url]; if (!k) return grabFile(url); let p = packs.get(k[0]); if (p) packs.delete(k[0]); else { p = grabFile(k[0]); p.catch(() => packs.delete(k[0])); if (packs.size > (small ? 16 : 40)) packs.delete(packs.keys().next().value); } packs.set(k[0], p);
  return (await p).slice(k[1], k[2], KIND[k[3] || url.split('.').pop()]);
}
async function bitmap(url, opt) { const b = await blob(url); try { return await createImageBitmap(b, opt); } catch { return await createImageBitmap(b); } }
const json = async u => JSON.parse(await (await blob(u)).text());
function pixels(b) { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height).data; }
async function bytes(url) { const b = await bitmap(url, RAW), d = pixels(b), n = d.length / 4, o = new Uint8Array(n * 3); for (let i = 0, j = 0; j < d.length; j += 4) { o[i++] = d[j]; o[i++] = d[j + 1]; o[i++] = d[j + 2]; } b.close?.(); return o; }

/* ---------- pictures ---------- */
const store = new Map(), MAXN = small ? 11 : 18, MAXS = small ? 5 : 9; let tick = 0, tmp = null, fbo = null, busyGPU = 0;
const maxTex = () => Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), small ? 4096 : 8192);
function picture(s, bmp) { // colour picture -> brightness texture and half-size colour texture, with mip maps
  tmp ||= tex(gl.LINEAR, gl.REPEAT); fill(tmp, bmp); fbo ||= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.bindVertexArray(null); gl.useProgram(pC.p); const w0 = bmp.width, h0 = bmp.height;
  for (const [k, w, h, int, fmt, m] of [['P', w0, h0, gl.R8, gl.RED, 0], ['C', w0 >> 1, h0 >> 1, gl.RG8, gl.RG, 1]]) { const t = tex(gl.LINEAR, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); bind(pC.u.S, tmp, 0); gl.uniform1i(pC.u.m, m); gl.uniform2f(pC.u.sz, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); if (s[k]) gl.deleteTexture(s[k]); s[k] = t; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tmp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
}
function light(s, bmp) { // brightness per direction for the eye, and soft light for people and cars
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, 64, 32); const d = x.getImageData(0, 0, 64, 32).data, yaw = N[s.id].y; s.lum = new Float32Array(2048); const sh = new Float32Array(27);
  for (let y = 0; y < 32; y++) { const ph = (.5 - (y + .5) / 32) * PI, cs = Math.cos(ph), sn = Math.sin(ph), dw = cs * (PI / 32) * (TAU / 64); for (let i = 0; i < 64; i++) { const j = (y * 64 + i) * 4, al = yaw - ((i + .5) / 64 - .5) * TAU, X = cs * Math.cos(al), Y = sn, Z = -cs * Math.sin(al); s.lum[y * 64 + i] = (d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114) / 255; const b = [.282095, .488603 * Y, .488603 * Z, .488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, .315392 * (3 * Z * Z - 1), 1.092548 * X * Z, .546274 * (X * X - Y * Y)]; for (let q = 0; q < 3; q++) { const v = Math.pow(d[j + q] / 255 * (N[s.id].g?.[q] || 1), 2.2) * dw; for (let k = 0; k < 9; k++) sh[k * 3 + q] += v * b[k]; } } }
  s.sh = sh; s.E ||= tex(gl.LINEAR, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); fill(s.E, bmp); gl.generateMipmap(gl.TEXTURE_2D);
}
function need(id, big = true) {
  let s = store.get(id); if (s) { s.t = ++tick; if (big && s.ok && !s.big && !s.sharp) sharpen(s); return s; }
  s = { t: ++tick, ok: false, sharp: false, id }; store.set(id, s); s.want = big;
  s.p = (async () => {
    const [d, lo] = await Promise.all([bitmap(`d/${id}.png`, RAW), bitmap(`p/${id}_s.jpg`)]); if (!store.has(id)) return;
    s.D = tex(gl.NEAREST); fill(s.D, d); d.close?.(); light(s, lo); picture(s, lo); lo.close?.(); s.ok = true; if (s.want) await sharpen(s);
  })().catch(e => { console.warn(id, e.message); s.bad = true; });
  const keep = new Set([...slots.map(s => s.id), ...outS.map(s => s.id), next, main, helper]), old = [...store.values()].sort((a, b) => a.t - b.t).filter(o => !keep.has(o.id) && o !== s && (o.ok || o.bad) && !(o.big && !o.sharp)); let n = [...store.values()].filter(o => o.big).length;
  for (const o of old) { if (store.size <= MAXN && n <= MAXS) break; if (store.size <= MAXN && !o.big) continue; if (o.big) n--; for (const k of 'PCDE') if (o[k]) gl.deleteTexture(o[k]); store.delete(o.id); }
  return s;
}
let queue = 0;
async function sharpen(s) { s.big = true; while (queue > 1) await wait(60); if (!store.has(s.id)) return; queue++; try { const m = maxTex(), b = await bitmap(`p/${s.id}.jpg`, m < 6000 ? { resizeWidth: 4096, resizeHeight: 2048, resizeQuality: 'high' } : undefined); if (store.has(s.id)) { picture(s, b); s.sharp = true; } b.close?.(); } catch (e) { console.warn(s.id, e.message); s.big = false; } finally { queue--; } }

/* ---------- model parts ---------- */
const zones = new Map();   // id -> { ok, vao, n, cells, at, or, glass }
const undlt = (o, a, n) => { for (let i = 1, k = a + 1; i < n; i++, k++) o[k] = (o[k] + o[k - 1]) & 255; };
function geometry(o, j) { // delta coded bytes -> position, texture coordinate, colour
  const n = j.n, P = new Float32Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4); let a = 0; const nx = () => { undlt(o, a, n); const b = o.subarray(a, a + n); a += n; return b; };
  for (let x = 0; x < 3; x++) { const h = nx(), m = nx(), l = nx(), lo = j.lo[x], s = 1 / j.sc, t = [0, 2, 1][x], sg = x === 1 ? -1 : 1; for (let i = 0; i < n; i++) P[i * 3 + t] = sg * (((h[i] << 16) | (m[i] << 8) | l[i]) + lo) * s; }
  for (let x = 0; x < 2; x++) { const h = nx(), l = nx(); for (let i = 0; i < n; i++) U[i * 2 + x] = (h[i] << 8) | l[i]; } for (let x = 0; x < 4; x++) { const h = nx(); for (let i = 0; i < n; i++) C[i * 4 + x] = h[i]; } return { n, P, U, C };
}
let quadIx = null, quadN = 0; const quads = n => { if (n > quadN) { quadN = Math.max(n, 60000); const a = new Uint32Array(quadN * 6); for (let i = 0, k = 0; i < quadN; i++) { const v = i * 4; a[k++] = v; a[k++] = v + 1; a[k++] = v + 2; a[k++] = v; a[k++] = v + 2; a[k++] = v + 3; } if (!quadIx) quadIx = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); } return quadIx; };
const vbo = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
function vao(g) { const ix = quads(g.n / 4), v = gl.createVertexArray(); gl.bindVertexArray(v); vbo(g.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); vbo(g.U); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0); vbo(g.C); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix); gl.bindVertexArray(null); return v; }
function surface(bmp) { const t = tex(gl.LINEAR, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); fill(t, bmp, gl.RGB8, gl.RGB); gl.generateMipmap(gl.TEXTURE_2D); bmp.close?.(); return t; }
const half = (w, h) => { const m = small ? 2048 : 4096, k = Math.min(1, m / Math.max(w, h)); return k < 1 ? { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' } : undefined; };
function zoneNeed(z) {
  let s = zones.get(z); if (s) return s; s = { id: z, ok: false }; zones.set(z, s); const I = W.zones[z];
  s.p = (async () => {
    const [j, o, at, or, gj, go] = await Promise.all([json(`g/${z}.json`), bytes(`g/${z}.png`), bitmap(`g/${z}.jpg`, half(4096, I.ah)), I.ortho ? bitmap(`g/${z}_o.jpg`, half(I.ortho[3], I.ortho[4])) : null, I.glass ? json(`g/${z}_g.json`) : null, I.glass ? bytes(`g/${z}_g.png`) : null]), lf = I.leaves ? await Promise.all([json(`g/${z}_p.json`), bytes(`g/${z}_p.png`)]) : null;
    const g = geometry(o, j); quads(g.n / 4); s.vao = vao(g); s.cells = j.cells; s.at = surface(at); if (or) s.or = surface(or); if (gj) { const q = geometry(go, gj); s.gv = vao(q); s.gn = q.n / 4; } if (lf) s.lf = leafVao(geometry(lf[1], lf[0]), 1); s.ok = true;
  })().catch(e => { console.warn(z, e.message); s.bad = true; setTimeout(() => zones.delete(z), 5000); }); return s;
}
function leafVao(g, many) { // corner, middle of the leaf, colour, and place per copy; space: a, b, up
  const n = g.n, Q = new Float32Array(n * 3), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = g.P[i * 3]; P[i * 3 + 1] = -g.P[i * 3 + 2]; P[i * 3 + 2] = g.P[i * 3 + 1]; } for (let i = 0; i < n; i += 4) for (let k = 0; k < 3; k++) { const m = (P[i * 3 + k] + P[i * 3 + 3 + k] + P[i * 3 + 6 + k] + P[i * 3 + 9 + k]) / 4; for (let v = 0; v < 4; v++) Q[(i + v) * 3 + k] = m; }
  quads(n / 4); const v = gl.createVertexArray(); gl.bindVertexArray(v); vbo(P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); vbo(Q); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); vbo(g.C); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, many * 24, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(3, 1); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(4, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIx); gl.bindVertexArray(null); return { v, ib, n: n / 4 };
}
const trees = { ok: false, inst: [] };
async function treesLoad() {
  const [j, o] = await Promise.all([json('g/trees.json'), bytes('g/trees.png')]), g = geometry(o, j); const v = leafVao(g, j.inst.length); trees.vao = v.v; trees.ib = v.ib; trees.kinds = j.kinds; trees.inst = j.inst; trees.ok = true;
}

/* ---------- where one can walk ---------- */
const grids = new Map();
async function gridNeed(id) { let g = grids.get(id); if (g) return g.p; g = { ...W.grids[id] }; grids.set(id, g); g.p = (async () => { const b = await bitmap(`g/walk_${id}.png`, RAW), d = pixels(b), n = d.length / 4; g.F = new Uint8Array(n); g.Z = new Uint8Array(n); g.S = new Uint8Array(n); for (let i = 0; i < n; i++) { g.F[i] = d[i * 4]; g.Z[i] = d[i * 4 + 1]; g.S[i] = d[i * 4 + 2]; } g.W = b.width; g.H = b.height; return g; })(); return g.p; }
let G = null;                                  // grid of the current level
const samp = (a, b, K, s) => { const x = (a - G.a0) / G.s - .5, y = (b - G.b0) / G.s - .5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; if (i < 0 || j < 0 || i >= G.W - 1 || j >= G.H - 1) return 0; const k = j * G.W + i; return ((K[k] * (1 - u) + K[k + 1] * u) * (1 - v) + (K[k + G.W] * (1 - u) + K[k + G.W + 1] * u) * v) * s; };
const free = (a, b) => samp(a, b, G.F, .05), ground = (a, b) => { const i = Math.floor((a - G.a0) / G.s), j = Math.floor((b - G.b0) / G.s); return i < 0 || j < 0 || i >= G.W || j >= G.H ? 0 : samp(a, b, G.Z, .02) + G.z0; }, sunny = (a, b) => samp(a, b, G.S, 1 / 255);
const R = .27;
function push(a, b) { for (let i = 0; i < 6; i++) { const f = free(a, b); if (f >= R) return [a, b, true]; const h = .12; let gx = free(a + h, b) - free(a - h, b), gy = free(a, b + h) - free(a, b - h); const l = Math.hypot(gx, gy); if (l < 1e-4) return [a, b, false]; const d = R - f + .005; a += gx / l * d; b += gy / l * d; } return [a, b, free(a, b) > R * .8]; }
function los(a0, b0, a1, b1) { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.ceil(L / .25); for (let i = 1; i < n; i++) { const t = i / n; if (free(mix(a0, a1, t), mix(b0, b1, t)) <= .02) return i * .25; } return 1e9; }
function nearest(a, b, r = 14) { if (free(a, b) >= R) return [a, b]; for (let q = .3; q < r; q += .3) for (let k = 0; k < 24; k++) { const x = a + q * Math.cos(k * TAU / 24), y = b + q * Math.sin(k * TAU / 24); if (free(x, y) >= R + .1) return [x, y]; } return null; }
function findPath(a0, b0, a1, b1) { for (const [c, m] of [[.4, 26], [.4, 80], [.8, 170]]) { const p = astar(a0, b0, a1, b1, c, m); if (p) return p; } return null; } // near routes first, then wider ones round whole buildings
function astar(a0, b0, a1, b1, c, m) {
  const x0 = Math.min(a0, a1) - m, y0 = Math.min(b0, b1) - m, w = Math.ceil((Math.abs(a1 - a0) + 2 * m) / c), h = Math.ceil((Math.abs(b1 - b0) + 2 * m) / c); if (w * h > 700000) return null; const g = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), id = (a, b) => Math.round((b - y0) / c) * w + Math.round((a - x0) / c), s = id(a0, b0), e = id(a1, b1), ex = e % w, ey = e / w | 0, hp = [], hv = [];
  const pu = (v, f) => { let i = hp.length; hp.push(f); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hp[p] <= f) break; hp[i] = hp[p]; hv[i] = hv[p]; i = p; } hp[i] = f; hv[i] = v; }, po = () => { const r = hv[0], f = hp.pop(), v = hv.pop(); if (hp.length) { let i = 0; for (; ;) { let k = 2 * i + 1; if (k >= hp.length) break; if (k + 1 < hp.length && hp[k + 1] < hp[k]) k++; if (hp[k] >= f) break; hp[i] = hp[k]; hv[i] = hv[k]; i = k; } hp[i] = f; hv[i] = v; } return r; };
  g[s] = 0; pu(s, 0); let n = 0; while (hp.length && n++ < 420000) { const v = po(); if (v === e) { const p = []; for (let q = e; q >= 0; q = from[q]) p.push([x0 + (q % w) * c, y0 + (q / w | 0) * c]); p.reverse(); p[0] = [a0, b0]; p[p.length - 1] = [a1, b1]; const o = [p[0]]; let i = 0; while (i < p.length - 1) { let k = Math.min(p.length - 1, i + 90); for (; k > i + 1; k--) if (wide(p[i], p[k])) break; o.push(p[k]); i = k; } return o; }
    const x = v % w, y = v / w | 0; for (let q = 0; q < 8; q++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][q], dy = [0, 0, 1, -1, 1, -1, 1, -1][q], X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const f = free(x0 + X * c, y0 + Y * c); if (f < R + .02) continue; const t = Y * w + X, k = g[v] + (q > 3 ? 1.414 : 1) * (f < .6 ? 1.6 : 1); if (k < g[t] - 1e-4) { g[t] = k; from[t] = v; pu(t, k + Math.hypot(X - ex, Y - ey)); } } } return null;
}
const wide = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / .15); for (let i = 1; i < n; i++) if (free(mix(p[0], q[0], i / n), mix(p[1], q[1], i / n)) < R + .02) return false; return true; };

/* ---------- position, level, nearest picture ---------- */
const cam = { a: 0, b: 0, z: EYE, g: 0, yaw: 0, pitch: 0, fov: innerWidth < innerHeight ? 80 : 70 }; let L = null, lvl = null;      // L: level data in use
const SPEED = [['เดิน', 1.5], ['เร็ว', 3.2], ['วิ่ง', 6.5], ['เร็วมาก', 13]]; let gear = 1, path = [], vel = [0, 0], stepPhase = 0, bob = 0, dim = 1, busy = false, moved = 0;
function level(id) { // ground or a floor: { zones, dz, nodes }
  if (W.levels[id]) return { id, dz: 0, ...W.levels[id] }; const [t, f] = id.split('-'), T = W.towers[t], F = T.floors[f] || T.typ, b = W.levels[F.L]; return { ...b, id, base: F.L, dz: Math.round((T.z0 + 3.6 * (+f - T.f0) - b.z) * 1e4) / 1e4, own: T.own, t: T.n, n: F.n || b.n, note: F.n ? F.note : b.note, sign: F.sign, f: +f, tw: t };
}
const npos = id => { const p = N[id].p; return L.dz && L.nodes.includes(id) ? [p[0], p[1], p[2] + L.dz] : p; };
const KS = 3, slots = [0, 1, 2].map(() => ({ id: null, f: 0 })); let outS = [], rt = 0, next = null, main = null;   // pictures being laid on the model, each with its share
const roofed = (a, b) => W.areas.some(p => p.in && p.L === 'G' && a >= p.r[0] && a <= p.r[1] && b >= p.r[2] && b <= p.r[3] && (!p.q || within(p.q, a, b)));
function rank(a, b, k, dir = 0) { // pictures near a place; one that cannot see the place, lies behind, or was taken on the other side of the glass counts as farther
  const o = [], ro = L.id === 'G' ? roofed(a, b) : null, cx = Math.cos(cam.yaw), cy = Math.sin(cam.yaw); for (const id of L.nodes) { const p = N[id].p, dx = p[0] - a, dy = p[1] - b, d = Math.hypot(dx, dy); if (d < 120) o.push([d * (1 - dir * (dx * cx + dy * cy) / (d + .8)) * (ro !== null && !!N[id].o === ro ? 1.9 : 1), id, d]); } o.sort((x, y) => x[0] - y[0]); const c = o.slice(0, 9); for (const q of c) { const p = N[q[1]].p, l = los(p[0], p[1], a, b); if (l < q[2] - .5) q[0] = q[0] * 1.3 + 6; } c.sort((x, y) => x[0] - y[0]); return c.slice(0, k); }
function choose(dt, force) {
  rt -= dt; if (rt > 0 && !force) return; rt = .1; const v = Math.hypot(...vel), ah = Math.min(9, v * .9), q = rank(cam.a, cam.b, small ? 6 : 8, .16); if (!q.length) return; const f = ah > .6 ? rank(cam.a + vel[0] / v * ah, cam.b + vel[1] / v * ah, 1)[0] : null; next = f ? f[1] : null;
  q.slice(0, small ? 2 : 3).forEach((x, i) => need(x[1], i < 1 || v < 5)); if (helper) need(helper); if (next) need(next); for (const o of outS) need(o.id); if (queue < 1 && store.size < MAXN) for (const x of q) if (!store.has(x[1])) { need(x[1], false); break; }
  if (force) { const ok = q.filter(x => store.get(x[1])?.ok).slice(0, KS); if (ok.length) { slots.forEach((s, i) => { s.id = ok[i]?.[1] || null; s.f = s.id ? 1 : 0; s.on = !!s.id; }); main = slots[0].id; } return; }
  const sc = new Map(rank(cam.a, cam.b, 9, .16).map(x => [x[1], x[0]])), C = [...sc].filter(x => store.get(x[0])?.ok).map(([id, d]) => [id, d - (slots.some(s => s.id === id && s.on) ? .9 : 0)]).sort((x, y) => x[1] - y[1]).slice(0, 3).map(x => x[0]);
  if (!C.length) return; lead = C.slice(0, 2); const third = helper && store.get(helper)?.ok && !lead.includes(helper) ? helper : small ? null : C[2]; C.length = lead.length; if (third) C.push(third); for (const s of slots) s.on = !!s.id && C.includes(s.id); for (const id of C) if (!slots.some(s => s.id === id)) { const e = slots.slice(0, KS).find(s => !s.id || s.f <= 0 && !s.on); if (e) { e.id = id; e.f = 0; e.on = true; } }
  let b = null, w = 0; for (const s of slots) if (s.id && s.f > 0) { const p = N[s.id].p, k = s.f / (Math.hypot(p[0] - cam.a, p[1] - cam.b) + .6); if (k > w) { w = k; b = s.id; } } main = b || main;
}
/* the third picture is the one that shows most of what the two nearest miss (behind a tree, inside a shop): eight at a time are tried on a tiny image */
let helper = null, gain3 = 0, lead = []; const scout = { w: 64, h: 36, t: 0, k: 0, maps: new Map() };
function seeNeed(id) { const m = scout.maps; if (!m.has(id)) { m.set(id, null); bitmap(`g/see_${id}.png`, RAW).then(b => { const d = pixels(b), n = b.height / 64, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 128, 64, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); b.close?.(); m.set(id, t); }).catch(e => console.warn(e.message)); } return m.get(id); }
function scoutDraw(ids, map) {
  const o = scout; if (!o.fb) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, o.w, o.h); o.fb = gl.createFramebuffer(); const T = [0, 1].map(() => { const t = tex(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); T.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); o.b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, o.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, o.w * o.h * 8, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); o.d = new Uint8Array(o.w * o.h * 8); }
  const M = matrix(basis()), cy = cam.z + bob, P = new Float32Array(40), Y = new Float32Array(10); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.viewport(0, 0, o.w, o.h); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const u = common(pV, M);
  for (let i = 0; i < 10; i++) { const x = i < 2 ? lead[i] || lead[0] : ids[i - 2] || lead[0], p = npos(x); P.set([p[0] - cam.a, p[2] - cy, -(p[1] - cam.b), N[x].y], i * 4); Y[i] = L.nodes.indexOf(x); } gl.uniform4fv(u.nn, P); gl.uniform1fv(u.ly, Y); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, map); gl.uniform1i(u.SD, 0); const st = stat; stat = { f: 0, d: 0 };
  for (const z of L.zones) if ('xc'.includes(z) ? !outS.length : near(z) < 40) drawZone(z, 'xc'.includes(z) ? 0 : L.dz, cy, u); stat = st; gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, o.b); for (let i = 0; i < 2; i++) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, o.w, o.h, gl.RGBA, gl.UNSIGNED_BYTE, i * o.w * o.h * 4); } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); o.ids = ids; o.f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
}
function scoutRead(wait) {
  const o = scout; if (!o.f) return; if (wait) gl.finish(); else if (gl.clientWaitSync(o.f, 0, 0) === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(o.f); o.f = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, o.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, o.d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const S = new Float64Array(8), n = o.w * o.h * 4; let t = 0;
  for (let y = 0, i = 0; y < o.h; y++) for (let x = 0; x < o.w; x++, i += 4) { const w = 1.3 - Math.hypot(x / o.w - .5, y / o.h - .5); t += w; for (let c = 0; c < 4; c++) { S[c] += w * o.d[i + c]; S[c + 4] += w * o.d[n + i + c]; } }
  o.ids.forEach((id, i) => { const g = S[i] / t / 255; if (dbgOn) (o.log ||= {})[id] = +(g * 100).toFixed(2); if (id === helper) { gain3 = g; if (g < .0012) helper = null; } }); o.ids.forEach((id, i) => { const g = S[i] / t / 255; if (id !== helper && g > .0025 && g > (helper ? gain3 : 0) * 1.25 + .0012) { helper = id; gain3 = g; } });
}
function scoutStep(dt, all) { // a few tries in a second; the picture in use is measured again every time
  const o = scout, map = seeNeed(L.base || L.id); if (o.f) scoutRead(all); if (o.f || !map) return; o.t -= dt; if ((o.t > 0 && !all) || !lead.length) return; o.t = small ? .3 : .15; if (helper && (lead.includes(helper) || !L.nodes.includes(helper))) { helper = null; gain3 = 0; }
  const x = cam.a + Math.cos(cam.yaw) * (L.in ? 5 : 22), y = cam.b + Math.sin(cam.yaw) * (L.in ? 5 : 22), c = L.nodes.filter(i => !lead.includes(i) && i !== helper).map(i => { const p = N[i].p; return [Math.hypot(p[0] - x, p[1] - y) + .5 * Math.hypot(p[0] - cam.a, p[1] - cam.b), i]; }).sort((p, q) => p[0] - q[0]).slice(0, 35).map(p => p[1]), n = Math.ceil(c.length / 7); if (!n) return;
  const part = k => [...(helper ? [helper] : []), ...c.slice(k * 7, k * 7 + 7)]; if (all) { for (let k = 0; k < n; k++) { scoutDraw(part(k), map); scoutRead(true); } return; } scoutDraw(part(o.k++ % n), map);
}
function fade(dt) { const v = Math.hypot(...vel), k = dt / (v > 5 ? .22 : .42); let any = false; for (const s of slots) { if (s.on) any = true; s.f = clamp(s.f + (s.on ? k : -k), 0, 1); } if (!any && slots.every(s => s.f <= 0)) slots[0].f = slots[0].id ? 1 : 0; }
const inUse = list => { const l = list.filter(s => s.id && s.f > 0 && store.get(s.id)?.ok).sort((a, b) => (b.id === main) - (a.id === main)); if (!l.length && store.get(main)?.ok) l.push({ id: main, f: 1 }); return l; };
function nodeUniforms(u, list, cy) { // the first picture must be the closest one: it is tested first and mostly wins
  const l = inUse(list), w = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const e = l[i] || l[0], s = store.get(e.id), p = npos(e.id), n = N[e.id]; if (l[i]) w[i] = sstep(0, 1, e.f); bind(u['P' + i], s.P, i * 3); bind(u['C' + i], s.C, i * 3 + 1); bind(u['D' + i], s.D, i * 3 + 2); gl.uniform4f(u['n' + i], p[0] - cam.a, p[2] - cy, -(p[1] - cam.b), n.y); gl.uniform3fv(u['g' + i], n.g || [1, 1, 1]); }
  gl.uniform3fv(u.fw, w); gl.uniform1f(u.tol, 0); gl.uniform1f(u.pxa, cam.fov * D2R / vh); if (u.eb) gl.uniform1f(u.eb, 1e-6);
}
const shMix = new Float32Array(27); function lightMix() { shMix.fill(0); let t = 0; for (const s of slots) { const S = s.id && store.get(s.id); if (!S?.sh || s.f <= 0) continue; const p = N[s.id].p, k = s.f / ((p[0] - cam.a) ** 2 + (p[1] - cam.b) ** 2 + 1.5); t += k; for (let i = 0; i < 27; i++) shMix[i] += S.sh[i] * k; } if (t) for (let i = 0; i < 27; i++) shMix[i] /= t; return shMix; }

/* ---------- drawing ---------- */
let vw = 0, vh = 0, slow = 0, scale = 1, eye = 1, time = 0, sky = null, white = null, grit = null;
function gritTex() { // tiling speckle with detail from a few millimetres to a hand's width
  const S = 256, f = new Float32Array(S * S); let q = 7; const rnd = () => { q = (q * 1103515245 + 12345) & 0x7fffffff; return q / 0x7fffffff - .5; };
  for (const [c, a] of [[1, .42], [2, .36], [4, .24], [8, .16], [16, .12], [32, .1]]) { const m = S / c, g = Float32Array.from({ length: m * m }, rnd); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / c, Y = y / c, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, k = (a, b) => g[(b % m) * m + a % m]; f[y * S + x] += a * ((k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v); } }
  const t = tex(gl.LINEAR, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, S, S, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(f, v => clamp(128 + v * 255, 0, 255))); gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
}
function adapt(dt) { const s = store.get(main); if (!s?.lum) return; const n = N[main].y, sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch); let a = 0, b = 0; for (let y = 4; y < 28; y += 1) { const ph = (.5 - (y + .5) / 32) * PI, cs = Math.cos(ph), sn = Math.sin(ph); for (let x = 0; x < 64; x += 2) { const al = n - ((x + .5) / 64 - .5) * TAU, k = cs * cp * Math.cos(al - cam.yaw) + sn * sp; if (k < .7) continue; const w = (k - .7) * cs; a += w * s.lum[y * 64 + x]; b += w; } } if (!b) return; const g = 1 / clamp(1 + (.42 - a / b) * 2.2, .95, 1.6), d = g - eye; eye += d * (dt > .2 ? 1 : 1 - Math.exp(-dt * 2.6)); }
function resize() { const r = Math.min(devicePixelRatio || 1, small ? 1.7 : 2) * scale, cap = small ? 1.5e6 : 3.7e6; let w = innerWidth * r, h = innerHeight * r; const k = Math.min(1, Math.sqrt(cap / (w * h))); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k)); if (w === vw && h === vh) return; vw = cv.width = w; vh = cv.height = h; }
const basis = () => { const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); return { f: [cy * cp, sp, -sy * cp], r: [sy, 0, cy], u: [-cy * sp, cp, sy * sp] }; };
function matrix({ f, r, u }) { const t = 1 / Math.tan(cam.fov * D2R / 2), n = .06, F = 9000, k = t * vh / vw, A = (F + n) / (n - F), B = 2 * F * n / (n - F); return new Float32Array([r[0] * k, u[0] * t, -f[0] * A, f[0], r[1] * k, u[1] * t, -f[1] * A, f[1], r[2] * k, u[2] * t, -f[2] * A, f[2], 0, 0, B, 0]); }
let planes = []; const setPlanes = ({ f, r, u }) => { const t = Math.tan(cam.fov * D2R / 2), k = t * vw / vh; planes = [[1, r, k], [-1, r, k], [1, u, t], [-1, u, t]].map(([s, v, k]) => { const n = [0, 1, 2].map(i => f[i] * k + s * v[i]), l = Math.hypot(...n); return n.map(x => x / l); }); planes.push(f); };
const boxIn = (x0, y0, z0, x1, y1, z1) => { for (const p of planes) if (Math.max(x0 * p[0], x1 * p[0]) + Math.max(y0 * p[1], y1 * p[1]) + Math.max(z0 * p[2], z1 * p[2]) < 0) return false; return true; };
const ballIn = (x, y, z, r) => { for (const p of planes) if (x * p[0] + y * p[1] + z * p[2] < -r) return false; return true; };
let stat = {};
function drawZone(z, dz, cy, u = pW.u) {
  const s = zones.get(z); if (!s?.ok) return; bind(u.AT, s.at, 9); bind(u.OR, s.or || white, 10); bind(u.NZ, grit, 11); const o = W.zones[z].ortho; if (o) gl.uniform4f(u.orx, o[0], o[1], o[2] / o[3], o[2] / o[4]); gl.uniform3f(u.sh, -cam.a, dz - cy, cam.b); gl.bindVertexArray(s.vao); let a = -1, e = -1;
  const go = () => { if (a >= 0) { gl.drawElements(gl.TRIANGLES, (e - a) * 6, gl.UNSIGNED_INT, a * 24); stat.f += e - a; stat.d++; } a = -1; };
  for (const c of s.cells) { const own = c[8] && c[8] === L.own; if (own || !boxIn(c[2] - cam.a, c[4] + dz - cy, -(c[6] - cam.b), c[5] - cam.a, c[7] + dz - cy, -(c[3] - cam.b))) { go(); continue; } if (a < 0) a = c[0]; else if (c[0] !== e) { go(); a = c[0]; } e = c[0] + c[1]; } go();
}
const treeSort = [];
function drawTrees(cy) {
  if (!trees.ok || L.notrees) return; const u = pT.u, lim = small ? .6 : 1, by = new Map(); for (const q of trees.inst) { const K = trees.kinds[q[0]], dx = q[1] - cam.a, dy = q[2] - cam.b, d = Math.hypot(dx, dy, q[3] - cy + 4), rad = 11 * q[4]; if (!ballIn(dx, q[3] + 5 - cy, -dy, rad)) continue; let f = K[2] ? 1 : clamp(16 * lim / Math.max(d - 6, 1), .045, 1); f = f > .75 ? 1 : f > .35 ? .5 : f > .16 ? .25 : f > .08 ? .12 : .06; const k = q[0] + '|' + f; if (!by.has(k)) by.set(k, [q[0], f, []]); by.get(k)[2].push(q); }
  gl.uniform3f(u.camW, cam.a, cy, -cam.b); gl.uniform1f(u.time, calm ? 0 : time); gl.uniform1f(u.tol, 3); gl.bindVertexArray(trees.vao); const buf = new Float32Array(trees.inst.length * 6);
  for (const [k, f, L] of by.values()) { L.forEach((q, i) => buf.set([q[1], q[2], q[3], q[4], q[5] * D2R, 0], i * 6)); gl.bindBuffer(gl.ARRAY_BUFFER, trees.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, L.length * 6)); const K = trees.kinds[k], n = Math.max(8, Math.round(K[1] * f)); gl.uniform1f(u.grow, Math.min(4.2, Math.pow(f, -.5)) * (K[2] ? 1 : 1.16)); gl.uniform1f(u.ragged, K[2] ? 0 : Math.min(1.6, .75 * Math.pow(f, -.5))); gl.drawElementsInstanced(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, K[0] * 24, L.length); stat.f += n * L.length; stat.d++; } gl.uniform1f(u.tol, 0);
}
const common = (p, M) => { gl.useProgram(p.p); const u = p.u; if (u.M) gl.uniformMatrix4fv(u.M, false, M); if (u.eye) gl.uniform1f(u.eye, eye); if (u.dim) gl.uniform1f(u.dim, dim); if (u.vp) gl.uniform2f(u.vp, vw, vh); if (u.camW) gl.uniform3f(u.camW, cam.a, cam.z + bob, -cam.b); return u; };
function draw(dt) {
  if (!store.get(main)?.ok) return false; const bs = basis(), M = matrix(bs), cy = cam.z + bob; setPlanes(bs); stat = { f: 0, d: 0 }; const far = outS.length ? outS : slots;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, vw, vh); gl.clearColor(.6, .7, .78, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
  let u = common(pW, M); nodeUniforms(u, slots, cy); const own = L.zones.filter(z => !'xc'.includes(z)), out = L.zones.filter(z => 'xc'.includes(z)); gl.uniform1f(u.eb, 6e-5); for (const z of own) if (near(z) < 70) drawZone(z, L.dz, cy); gl.uniform1f(u.eb, 1e-6); const po = own.filter(z => near(z) < 45 && zones.get(z)?.lf); if (po.length) { u = common(pT, M); nodeUniforms(u, slots, cy); gl.uniform1f(u.eb, 6e-5); gl.uniform1f(u.tol, .3); gl.uniform1f(u.grow, 1); gl.uniform1f(u.ragged, 0); for (const z of po) { const f = zones.get(z).lf; gl.bindVertexArray(f.v); gl.bindBuffer(gl.ARRAY_BUFFER, f.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([0, 0, L.dz, 1, 0, 0])); gl.drawElementsInstanced(gl.TRIANGLES, f.n * 6, gl.UNSIGNED_INT, 0, 1); stat.f += f.n; stat.d++; } u = common(pW, M); nodeUniforms(u, slots, cy); }
  if (outS.length) nodeUniforms(u, far, cy); for (const z of out) drawZone(z, 0, cy);
  if (out.length) { u = common(pT, M); nodeUniforms(u, far, cy); drawTrees(cy); u = common(pS, M); gl.bindVertexArray(null); bind(u.SK, sky || white, 0); gl.uniform1f(u.hot, L.in ? .16 : 0); gl.uniformMatrix3fv(u.R, false, [...bs.r, ...bs.u, -bs.f[0], -bs.f[1], -bs.f[2]]); const k = Math.tan(cam.fov * D2R / 2); gl.uniform2f(u.F, k * vw / vh, k); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  crowd.draw({ gl, M, cam, cy, eye, dim, vw, vh, s: store.get(main), sh: lightMix(), n: N[main], ballIn, bind, stat, level: L });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const bo = board(); if (bo) { u = common(pB, M); bind(u.T, bo.t, 0); gl.bindVertexArray(bo.v); gl.drawArrays(gl.TRIANGLES, 0, bo.n); } u = common(pG, M); nodeUniforms(u, slots, cy); bind(u.EV, store.get(main).E, 9); for (const z of L.zones) { const s = zones.get(z); if (!s?.gv || near(z) > 60) continue; gl.uniform3f(u.sh, -cam.a, ('xc'.includes(z) ? 0 : L.dz) - cy, cam.b); gl.bindVertexArray(s.gv); gl.drawElements(gl.TRIANGLES, s.gn * 6, gl.UNSIGNED_INT, 0); }
  gl.depthMask(true); gl.bindVertexArray(null); tags(); meet.tags(); return true;
}
/* plain letters on a wall of one floor only (floors share their pictures) */
const boards = new Map(); function board() {
  const s = L.sign; if (!s) return; let b = boards.get(L.id); if (!b) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 768; c.height = Math.round(768 * s.h / s.w); x.font = `600 ${Math.round(c.height * .78)}px "IBM Plex Sans Thai","Noto Sans Thai",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 14; x.shadowOffsetX = 5; x.shadowOffsetY = 8; x.fillStyle = '#fff'; x.fillText(s.t, 384, c.height * .52, 730);
    const t = tex(gl.LINEAR, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); fill(t, c); gl.generateMipmap(gl.TEXTURE_2D); const V = []; for (const [a, d, z] of s.p) { const q = (u, v) => [a - s.n[1] * u * s.w / 2, L.dz + L.z + z + v * s.h / 2, -(d + s.n[0] * u * s.w / 2), (u + 1) / 2, (1 - v) / 2]; V.push(...q(-1, -1), ...q(1, -1), ...q(1, 1), ...q(-1, -1), ...q(1, 1), ...q(-1, 1)); }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); vbo(new Float32Array(V)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); boards.set(L.id, b = { t, v, n: V.length / 5 }); }
  return b;
}
const near = z => { const b = W.zones[z].box; return !b ? 0 : Math.hypot(Math.max(b[0] - cam.a, 0, cam.a - b[1]), Math.max(b[2] - cam.b, 0, cam.b - b[3])); };

/* ---------- what lies under a point of the screen, and the view from behind ---------- */
let pP = null, pf = null; function probe(x, y) { // { a, b, z, nz } of the model surface there, or null
  if (pP === false || !G) return null; if (!pP) { if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { pP = false; return null; } pP = prog(VS_W, `#version 300 es
precision highp float; in vec3 w; layout(location=0) out vec4 o; void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); o=vec4(w,n.y); }`); pf = gl.createFramebuffer(); const t = tex(gl.NEAREST), d = gl.createRenderbuffer(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 2, 2); gl.bindFramebuffer(gl.FRAMEBUFFER, pf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 2, 2); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); pP = false; return null; } }
  const bs = basis(), M = matrix(bs), cy = cam.z, keep = stat; setPlanes(bs); stat = { f: 0, d: 0 }; gl.bindFramebuffer(gl.FRAMEBUFFER, pf); gl.viewport(-Math.round(x / innerWidth * vw), -Math.round((1 - y / innerHeight) * vh), vw, vh); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pP.p); gl.uniformMatrix4fv(pP.u.M, false, M); for (const z of L.zones) if (near(z) < 12) drawZone(z, 'xc'.includes(z) ? 0 : L.dz, cy, pP.u); const o = new Float32Array(16); gl.readPixels(0, 0, 2, 2, gl.RGBA, gl.FLOAT, o); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, vw, vh); gl.bindVertexArray(null); stat = keep; if (gl.getError()) { return null; } if (!o[0] && !o[1] && !o[2]) return null; return { a: cam.a + o[0], b: cam.b - o[2], z: cy + o[1], nz: Math.abs(o[3]) };
}
let back = 0; const seat = { a: 0, b: 0, z: 0, on: false }; // looking over one's own shoulder: the camera stands behind, the walker stays where he is
function behind(dt) { // moves the camera back for drawing; returns a function that puts it back
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), far = small ? 2.3 : 2.6; let w = 0; if (meet.third) { for (w = .3; w < far; w += .15) { const a = cam.a - c * (w + .15) + s * .3 * Math.min(1, w), b = cam.b - s * (w + .15) - c * .3 * Math.min(1, w); if (free(a, b) < .1) break; } } back = w < back ? w : mix(back, w, 1 - Math.exp(-dt * 6)); if (back < .5) { seat.on = false; return () => { }; }
  const k = { a: cam.a, b: cam.b, z: cam.z }, cp = Math.cos(cam.pitch), h = Math.min(1, back); seat.on = true; cam.a -= c * back * cp - s * .3 * h; cam.b -= s * back * cp + c * .3 * h; cam.z = clamp(cam.z + .14 - Math.sin(cam.pitch) * back, cam.g + .25, cam.g + 2.35); return () => { cam.a = k.a; cam.b = k.b; cam.z = k.z; };
}

/* ---------- input ---------- */
const keys = new Set(), KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea,select')) { if (e.code === 'Escape') e.target.blur(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Enter' && meet.on && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); $('#say').focus(); return; } if (e.code === 'KeyV') { $('#self').click(); return; } if ((e.code === 'KeyF' || e.code === 'KeyG') && meet.first()) return; if (e.code === 'Escape') { panels(null); return; } if (/^Digit[1-4]$/.test(e.code)) { setGear(+e.code[5] - 1); return; } if (e.code === 'KeyF' && liftHere) { openLift(); return; } const k = KEY[e.code]; if (!k) return; if (document.activeElement && document.activeElement !== document.body && k !== 'run') document.activeElement.blur(); keys.add(k); e.preventDefault(); wake(); if (k !== 'run' && k !== 'tl' && k !== 'tr') path = []; });
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys.delete(k); }); addEventListener('blur', () => { keys.clear(); stick.x = stick.y = 0; });
const ptr = new Map(), stick = { x: 0, y: 0, id: null }; let down = null, spin = { x: 0, y: 0 }, pinch = 0, touched = false, mark = null;
const wake = () => { if (!touched) { touched = true; document.body.classList.add('used'); } };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); if (meet.studio) { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); meet.hold(true); return; } if (document.activeElement?.matches?.('input')) document.activeElement.blur(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; else { down = null; const [p, q] = [...ptr.values()]; pinch = Math.hypot(p.x - q.x, p.y - q.y); } spin.x = spin.y = 0; panels(null); });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (meet.studio) { meet.turn(dx * .011, dx * .35); return; }
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); cam.fov = clamp(cam.fov * pinch / d, 30, 92); pinch = d; return; }
  const k = cam.fov * D2R / innerHeight * (coarse ? 1.15 : 1); cam.yaw += dx * k; cam.pitch = clamp(cam.pitch + dy * k, -1.4, 1.4); spin.x = mix(spin.x, dx * k, .5); spin.y = mix(spin.y, dy * k, .5); if (down) down.far += Math.abs(dx) + Math.abs(dy); if (down && down.far > 8) wake();
});
const up = e => { ptr.delete(e.pointerId); if (meet.studio) { meet.hold(false); down = null; return; } if (down && down.far < 8 && performance.now() - down.t < 500 && e.type === 'pointerup') tap(e.clientX, e.clientY); if (down && performance.now() - down.t < 40) spin.x = spin.y = 0; down = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); cam.fov = clamp(cam.fov * Math.exp(e.deltaY * .0009), 30, 92); }, { passive: false }); cv.addEventListener('dblclick', e => e.preventDefault());
function ray(x, y) { const { f, r, u } = basis(), t = Math.tan(cam.fov * D2R / 2), k = t * innerWidth / innerHeight, X = (x / innerWidth * 2 - 1) * k, Y = (1 - y / innerHeight * 2) * t, d = [0, 1, 2].map(i => f[i] + r[i] * X + u[i] * Y), l = Math.hypot(...d); return d.map(v => v / l); }
function project(a, b, z) { const { f, r, u } = basis(), d = [a - cam.a, z - cam.z, -(b - cam.b)], w = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (w < .05) return null; const t = Math.tan(cam.fov * D2R / 2), k = t * innerWidth / innerHeight; return { x: (1 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / w / k) / 2 * innerWidth, y: (1 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / w / t) / 2 * innerHeight, w }; }
function tap(x, y) { // walk to the tapped place, round obstacles
  wake(); if (busy || !G) return; const un = behind(0), d = ray(x, y), done = meet.tap(d, x, y), from = { a: cam.a, b: cam.b, z: cam.z }; un(); if (done) return; let q = null, last = null; for (let s = .5; s < 75; s += .15) { const a = from.a + d[0] * s, b = from.b - d[2] * s, z = from.z + d[1] * s - L.dz - L.z, f = free(a, b); if (f > .05) last = [a, b]; const g = ground(a, b); if (z <= g + .02) { q = [a, b]; break; } if (f <= 0 && s > 1.2 && z < g + 2.2) { q = last; break; } }
  if (!q && last && d[1] < .05) q = last; if (!q) return; const p = nearest(q[0], q[1], 6); if (!p) return; const r = Math.hypot(p[0] - cam.a, p[1] - cam.b) < .4 ? null : findPath(...(nearest(cam.a, cam.b, 2) || [cam.a, cam.b]), ...p) || (wide([cam.a, cam.b], p) ? [[cam.a, cam.b], p] : null); if (!r) { mark = { p, t: time, bad: true }; return; } path = r.slice(1); mark = { p, t: time };
}
const pad = $('#pad'), nub = $('#pad i'); pad.addEventListener('pointerdown', e => { stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); wake(); path = []; });
const padMove = e => { if (e.pointerId !== stick.id) return; const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
const padUp = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; nub.style.transform = ''; }; pad.addEventListener('pointermove', padMove); pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
function setGear(i) { gear = i; document.querySelectorAll('#speed button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }

/* ---------- moving ---------- */
function step(a, b) { // one step with sliding along walls
  const d = Math.hypot(a - cam.a, b - cam.b), n = Math.max(1, Math.ceil(d / .18)); let x = cam.a, y = cam.b; const ux = (a - x) / n, uy = (b - y) / n; for (let i = 0; i < n; i++) { const [p, q, ok] = push(x + ux, y + uy); if (!ok) break; if (Math.abs(ground(p, q) - ground(x, y)) > .5) break; x = p; y = q; } const m = Math.hypot(x - cam.a, y - cam.b); cam.a = x; cam.b = y; return m;
}
const within = (q, a, b) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > b) !== (q[j][1] > b) && a < (q[j][0] - q[i][0]) * (b - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
function move(dt) {
  if (busy || !G) return; const tn = (keys.has('tl') ? 1 : 0) - (keys.has('tr') ? 1 : 0); if (tn) cam.yaw += tn * 1.7 * dt; if (!ptr.size && Math.abs(spin.x) + Math.abs(spin.y) > 1e-5) { cam.yaw += spin.x; cam.pitch = clamp(cam.pitch + spin.y, -1.4, 1.4); const k = Math.exp(-dt * 6); spin.x *= k; spin.y *= k; }
  let fx = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0), sx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); if (stick.id != null) { fx = -stick.y; sx = stick.x; } const m = Math.min(1, Math.hypot(fx, sx)), top = SPEED[gear][1] * (keys.has('run') ? 2 : 1); let vx = 0, vy = 0;
  if (m > .08) { path = []; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), l = Math.hypot(fx, sx); vx = (c * fx + s * sx) / l * top * m; vy = (s * fx - c * sx) / l * top * m; }
  else if (path.length) { const g = path[0], dx = g[0] - cam.a, dy = g[1] - cam.b, d = Math.hypot(dx, dy); let rest = d; for (let i = 1; i < path.length; i++) rest += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d < .12 + top * dt) { path.shift(); } if (path.length) { const v = Math.min(top, .5 + rest * 2.2); vx = dx / (d || 1) * v; vy = dy / (d || 1) * v; } }
  const e = 1 - Math.exp(-dt * (m > .08 || path.length ? 9 : 12)); vel[0] += (vx - vel[0]) * e; vel[1] += (vy - vel[1]) * e; const v = Math.hypot(...vel); if (v < .02) { vel = [0, 0]; bob *= Math.exp(-dt * 8); }
  else { const want = v * dt, d = step(cam.a + vel[0] * dt, cam.b + vel[1] * dt); moved += d; if (d < want * .25) { vel[0] *= .5; vel[1] *= .5; if (path.length && (stuck += dt) > .7) { path = []; stuck = 0; } } else stuck = 0; gait(d, v); }
  const g = L.dz + L.z + ground(cam.a, cam.b); cam.g += (g - cam.g) * (1 - Math.exp(-dt * 11)); cam.z = cam.g + EYE;
}
let stuck = 0; function gait(d, v) { stepPhase += d; const k = .72 + Math.max(0, v - 1.5) * .22; bob = calm ? 0 : Math.sin(stepPhase / k * PI) ** 2 * .024; if (Math.floor(stepPhase / k) !== Math.floor((stepPhase - d) / k)) sound.step(L.in || !sunny(cam.a, cam.b)); }

/* ---------- going to another place or floor ---------- */
async function go(id, a, b, yaw, pitch = 0, how) {
  if (busy) return; busy = true; path = []; vel = [0, 0]; const l = level(id); $('#veil b').textContent = how || (l.f ? l.t + ' · ชั้น ' + l.f : ''); $('#veil').hidden = false; if (ready) for (let i = 0; i < 8; i++) { dim = 1 - (i + 1) / 8; await wait(calm ? 0 : 18); }
  G = await gridNeed(l.grid); const s = l.start; a ??= s[0]; b ??= s[1]; yaw ??= s[2] * D2R; L = l; lvl = id; const p = nearest(a, b) || [a, b]; cam.a = p[0]; cam.b = p[1]; cam.g = L.dz + L.z + ground(p[0], p[1]); cam.z = cam.g + EYE; cam.yaw = yaw; cam.pitch = pitch; for (const q of slots) { q.id = null; q.f = 0; q.on = false; } main = null; helper = null; gain3 = 0; lead = []; bob = 0;
  outS = L.out ? L.out.map(i => [Math.abs(N[i].p[2] - L.dz - L.z), i]).sort((x, y) => x[0] - y[0]).slice(0, 2).map(x => ({ id: x[1], f: 1 })) : [];
  if (outS.length && L.dz + L.z < 24) { const o = W.levels.G.nodes.filter(i => N[i].o && N[i].p[2] < 4).map(i => [Math.hypot(N[i].p[0] - cam.a, N[i].p[1] - cam.b), i]).sort((x, y) => x[0] - y[0])[0]; if (o) outS.push({ id: o[1], f: 1 }); }      // low floors: the street outside also from a picture taken there
  const q = rank(cam.a, cam.b, KS); choose(0, true); const zs = L.zones.filter(z => near(z) < 45).map(z => zoneNeed(z).p), t0 = performance.now(), done = i => store.get(i)?.ok || store.get(i)?.bad; crowd.level(L, W);
  await Promise.race([Promise.all(zs), wait(25000)]); while (![...q.map(x => x[1]), ...outS.map(o => o.id)].every(done) && performance.now() - t0 < 25000) await wait(30); choose(0, true); sound.scene(L.in ? 1 : 0); place = null; where();
  if (how) await wait(calm ? 100 : 500); $('#load').hidden = true; for (let i = 0; i < 10; i++) { dim = (i + 1) / 10; await wait(calm ? 0 : 20); } $('#veil').hidden = true; busy = false; hash();
}
let hashT = 0; function hash() { if (!ready || dbgOn) return; try { history.replaceState(null, '', `#${lvl},${cam.a.toFixed(1)},${cam.b.toFixed(1)},${Math.round(cam.yaw / D2R)}`); } catch { } }
let place = null; function where() { // name of the place one stands in
  const c = W.areas.filter(p => p.L === (L.base || L.id) || p.L === L.id).find(p => cam.a >= p.r[0] && cam.a <= p.r[1] && cam.b >= p.r[2] && cam.b <= p.r[3] && (!p.q || within(p.q, cam.a, cam.b))), n = L.f ? (L.n && c ? c.t : L.n) : c?.t || 'SCB Park รัชโยธิน', s = L.f ? L.t + ' · ชั้น ' + L.f : c?.s || 'SCB Park รัชโยธิน'; if (n + s === place) return; place = n + s; $('#here').textContent = n; $('#zone').textContent = s + ' · ภาพจำลอง AI' + (L.note || c?.note ? ' · ' + (L.note || c.note) : ''); sound.scene(L.in || c?.in ? 1 : 0);
}
let liftHere = null; function lifts() { const h = busy ? null : W.lifts.find(l => (l.L === L.id || l.L === L.base || (L.tw && l.L === L.grid)) && Math.hypot(l.p[0] - cam.a, l.p[1] - cam.b) < 4.2); if (h === liftHere) return; liftHere = h; const b = $('#lift'); b.innerHTML = ''; if (!h) return; const e = document.createElement('button'); e.textContent = 'เรียกลิฟต์'; e.onclick = openLift; b.append(e); }
function openLift(tw) { const id = typeof tw === 'string' ? tw : L.tw || liftHere?.t; if (!id) return; const T = W.towers[id], g = $('#floors .list'); $('#floors h2').textContent = 'ลิฟต์ ' + T.n; g.innerHTML = ''; for (const f of T.list) { const F = T.floors[f] || T.typ, b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); n.textContent = f; s.textContent = F.n || 'สำนักงาน (ผังสมมติ)'; b.append(n, s); if (F.n) b.className = 'known'; const cur = (L.tw === id && L.f === +f) || (F.L === 'G' && L.id === 'G' && liftHere?.t === id); if (cur) b.setAttribute('aria-current', 'true'); b.onclick = () => { panels(null); if (cur) return; if (F.L === 'G') go('G', F.at[0], F.at[1], F.at[2] * D2R, 0, 'กำลังลงลิฟต์'); else go(id + '-' + f, null, null, null, 0, 'กำลังไปชั้น ' + f); }; g.append(b); } panels('floors'); }

/* ---------- names in the view ---------- */
let labels = false; const tagBox = $('#tags'), tagEl = [];
function tags() {
  let k = 0; const put = (x, y, text, cls) => { let e = tagEl[k]; if (!e) { e = document.createElement('span'); tagBox.append(e); tagEl.push(e); } if (e.className !== cls) e.className = cls; if (e.textContent !== text) e.textContent = text; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; e.hidden = false; k++; };
  if (labels && !busy) { const used = []; const c = []; for (const p of W.poi) { if (p.L !== (L.base || L.id) && p.L !== L.id && !(p.top && L.id === 'G')) continue; const d = Math.hypot(p.p[0] - cam.a, p.p[1] - cam.b); if (d > p.r || d < .6) continue; if (!p.top && los(cam.a, cam.b, p.p[0], p.p[1]) < d - (p.m || 3.5)) continue; c.push([d, p]); } c.sort((a, b) => a[0] - b[0]); for (const [d, p] of c.slice(0, 14)) { const s = project(p.p[0], p.p[1], p.p[2] + L.dz); if (!s || s.x < 50 || s.x > innerWidth - 50 || s.y < 70 || s.y > innerHeight - 90) continue; if (used.some(q => Math.abs(q[0] - s.x) < 130 && Math.abs(q[1] - s.y) < 34)) continue; used.push([s.x, s.y]); put(s.x, s.y, p.t, 'poi'); } }
  if (mark) { const q = time - mark.t; if (q > (mark.bad ? .8 : 8) || (!path.length && !mark.bad && q > .4)) mark = null; else { const s = project(mark.p[0], mark.p[1], L.dz + L.z + ground(...mark.p)); if (s) put(s.x, s.y, mark.bad ? '×' : '◎', 'goal'); } }
  for (; k < tagEl.length; k++) tagEl[k].hidden = true;
}

/* ---------- sound (made in the browser) ---------- */
const sound = { on: false, c: null, scene() { }, step() { } };
function audio() {
  const C = new (window.AudioContext || window.webkitAudioContext)(), out = C.createGain(); out.gain.value = .8; out.connect(C.destination); const buf = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
  const wh = C.createBuffer(1, C.sampleRate, C.sampleRate), e = wh.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = Math.random() * 2 - 1;
  const loop = (b, f, q, type) => { const s = C.createBufferSource(), k = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(out); s.start(); return g; };
  const road = loop(buf, 520, .4, 'lowpass'), room = loop(buf, 240, .5, 'lowpass'), talk = loop(wh, 520, 1.1, 'bandpass'), lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .9; lg.gain.value = .003; lfo.connect(lg).connect(talk.gain); lfo.start(); let inside = 0;
  sound.scene = i => { inside = i; const t = C.currentTime; road.gain.setTargetAtTime(i ? .03 : .34, t, .6); room.gain.setTargetAtTime(i ? .30 : 0, t, .6); talk.gain.setTargetAtTime(i ? .008 : .001, t, .6); };
  sound.step = i => { if (!sound.on) return; const t = C.currentTime, s = C.createBufferSource(), k = C.createBiquadFilter(), g = C.createGain(); s.buffer = wh; k.type = 'bandpass'; k.frequency.value = (i ? 1500 : 760) * (.85 + Math.random() * .3); k.Q.value = .9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .11 : .15, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + (i ? .13 : .09)); s.connect(k).connect(g).connect(out); s.start(t, Math.random() * .6, .16); };
  sound.ping = () => { if (!sound.on) return; const t = C.currentTime; [660, 880].forEach((f, i) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .09); g.gain.linearRampToValueAtTime(.05, t + i * .09 + .01); g.gain.exponentialRampToValueAtTime(.0005, t + i * .09 + .22); o.connect(g).connect(out); o.start(t + i * .09); o.stop(t + i * .09 + .25); }); };
  const bird = () => { if (sound.on && !inside && document.visibilityState === 'visible') { const t = C.currentTime, n = 2 + Math.random() * 4 | 0, f = 2600 + Math.random() * 1500; for (let i = 0; i < n; i++) { const o = C.createOscillator(), g = C.createGain(), q = t + i * .13; o.frequency.setValueAtTime(f * (1 + Math.random() * .2), q); o.frequency.exponentialRampToValueAtTime(f * .8, q + .09); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.018, q + .015); g.gain.exponentialRampToValueAtTime(.0004, q + .1); o.connect(g).connect(out); o.start(q); o.stop(q + .12); } } setTimeout(bird, 2500 + Math.random() * 7000); }; bird(); sound.c = C;
}
$('#snd').onclick = e => { sound.on = !sound.on; if (sound.on && !sound.c) audio(); sound.c?.[sound.on ? 'resume' : 'suspend'](); place = null; e.currentTarget.setAttribute('aria-pressed', sound.on); };

/* ---------- panels ---------- */
function panels(id) { for (const p of ['places', 'map', 'about', 'floors', 'meet', 'qr', 'dress']) { const on = p === id && $('#' + p).hidden; $('#' + p).hidden = !on; $(`[data-p=${p}]`)?.setAttribute('aria-expanded', on); } if (id === 'map') me(); meet.dressing(!$('#dress').hidden); }
document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => panels(b.dataset.p)); document.querySelectorAll('.x').forEach(b => b.onclick = () => panels(null));
$('#lab').onclick = e => { labels = !labels; e.currentTarget.setAttribute('aria-pressed', labels); };
$('#still').onclick = e => { crowd.paused = !crowd.paused; e.currentTarget.setAttribute('aria-pressed', crowd.paused); e.currentTarget.textContent = crowd.paused ? 'ให้คนและรถขยับต่อ' : 'หยุดคนและรถไว้กับที่'; };
$('#full').onclick = () => { const d = document; (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)?.call(d.documentElement)?.catch?.(() => { }); };
if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('#full').hidden = true;
const sim = $('#sim'); $('#simgo').onclick = () => { panels(null); sim.hidden = false; const f = sim.querySelector('iframe'); if (!f.src) f.src = 'sim.html'; $('#simx').focus(); }; $('#simx').onclick = () => { sim.hidden = true; const f = sim.querySelector('iframe'); f.removeAttribute('src'); f.src = 'about:blank'; f.removeAttribute('src'); };
document.querySelectorAll('#speed button').forEach((b, i) => b.onclick = () => setGear(i));
let meDot = null; function me() { if (!meDot) return; meDot.setAttribute('transform', `translate(${-cam.b},${-cam.a}) rotate(${-cam.yaw / D2R})`); meDot.style.display = L?.f ? 'none' : ''; }
function build() {
  const g = $('#grid'); g.replaceChildren(...W.places.map(p => { const h = document.createElement('section'), t = document.createElement('h3'), u = document.createElement('div'); t.textContent = p.t; u.className = 'cards'; u.append(...p.l.map(q => { const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); i.src = `p/${q.i}_t.jpg`; i.alt = ''; i.loading = 'lazy'; i.width = 320; i.height = 200; s.textContent = q.t; b.append(i, s); b.onclick = () => { panels(null); wake(); q.w ? openLift(q.w) : go(q.L, q.p?.[0], q.p?.[1], q.p ? q.p[2] * D2R : null, 0, q.t); }; return b; })); h.append(t, u); return h; }));
  const S = 'http://www.w3.org/2000/svg', svg = $('#map svg'), [x0, x1, y0, y1] = W.map.box; svg.setAttribute('viewBox', `${-y1} ${-x1} ${y1 - y0} ${x1 - x0}`); // top of the map = toward the road
  for (const [cls, pts] of W.map.poly) { const e = document.createElementNS(S, 'polygon'); e.setAttribute('class', cls); e.setAttribute('points', pts.map(p => `${-p[1]},${-p[0]}`).join(' ')); svg.append(e); }
  for (const [a, b, t] of W.map.text) { const e = document.createElementNS(S, 'text'); e.setAttribute('x', -b); e.setAttribute('y', -a); e.textContent = t; svg.append(e); }
  meDot = document.createElementNS(S, 'path'); meDot.setAttribute('d', 'M0,-9 L6,7 L0,3.500 L-6,7Z'); meDot.setAttribute('class', 'me'); svg.append(meDot);
  svg.addEventListener('click', e => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m), a = -p.y, b = -p.x; const o = grids.get('G'); if (!o?.F) { panels(null); go('G', a, b, null, 0, 'กำลังไป'); return; } const k = G; G = o; const q = nearest(a, b, 40); G = k; if (q) { panels(null); wake(); go('G', q[0], q[1], cam.yaw, 0, 'กำลังไป'); } });
}
if (coarse) $('#hint').textContent = 'ลากเพื่อมองรอบตัว ใช้คันโยกหรือแตะพื้นเพื่อเดิน';

/* ---------- frame ---------- */
let last = 0, slowT = 0;
function advance(dt) { time += dt; move(dt); if (!busy) choose(dt); fade(dt); adapt(dt); for (const z of L.zones) if (!zones.has(z) && near(z) < 45) zoneNeed(z); crowd.step(dt, { cam, vel, L, G, free, ground, sunny, los, time, SPEED: 1, others: meet.shown }); meet.step(dt); }
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0, dt = Math.min(.1, raw); last = now; if (!ready || !L || document.visibilityState !== 'visible' || !sim.hidden) return; if (meet.studio) { meet.frame(dt); return; } advance(dt);
  const un = behind(dt), drawn = draw(dt); if (drawn && !busy) scoutStep(dt); un(); if (drawn && raw < .5) { if (raw > .036) { slowT += raw; if (slowT > 2.2 && scale > .55) { scale *= .86; slowT = 0; resize(); crowd.lower(); } } else slowT = Math.max(0, slowT - raw * .6); }
  if ((frame.k = (frame.k || 0) + 1) % 12 === 0 && !busy) { where(); lifts(); if (!$('#map').hidden) { me(); meet.mapDots($('#map svg')); } if (frame.k % 60 === 0) hash(); }
}
/* ---------- start ---------- */
(async () => {
  if (!gl) { $('#load').hidden = true; $('#fail').hidden = false; return; }
  try {
    { const w = await json('data/world.json'), k = {}; for (const f in w.pack || {}) { let at = 0; for (const [n, l, t] of w.pack[f]) { k[n] = [f, at, at + l, t]; at += l; } } w.packs = k; W = w; } N = W.nodes; for (const id in N) N[id].y *= D2R; for (const id in W.levels) W.levels[id].id = id;
    gl.bindVertexArray(null); pW = prog(VS_W, FS_W); pT = prog(VS_T, FS_T); pS = prog(VS_S, FS_S); pG = prog(VS_W, FS_G); pK = prog(VS_K, FS_K); pV = prog(VS_W, FS_V); pB = prog(VS_B, FS_B);
    pC = prog(VS_S, `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 sz; uniform int m; layout(location=0) out vec4 o; void main(){ vec3 c=texture(S,gl_FragCoord.xy/sz).rgb; float y=dot(c,vec3(.299,.587,.114)); o=m==0?vec4(y,0.,0.,1.):vec4((c.b-y)*.564334+.50196,(c.r-y)*.713267+.50196,0.,1.); }`);
    white = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 160, 165, 255])); grit = gritTex(); resize(); build(); setGear(1); addEventListener('resize', resize); crowd.init({ gl, prog, tex, fill, bitmap, bytes, json, vbo, W, small, pK, bind, calm, OUTC }); crowd.guests = meet.guests;
    const areaOf = (l, a, b) => W.areas.filter(p => p.L === l).find(p => a >= p.r[0] && a <= p.r[1] && b >= p.r[2] && b <= p.r[3] && (!p.q || within(p.q, a, b)))?.t || 'SCB Park รัชโยธิน';
    const from = meet.start(W); meet.init({ gl, prog, tex, fill, bitmap, bytes, blob, json, vbo, bind, OUTC, W, small, calm, coarse, cam, white: () => white, grit: () => grit, get L() { return L; }, get busy() { return busy; }, get vel() { return vel; }, get path() { return path; }, set path(v) { path = v; }, level, go, los, free, ground, sunny, project, probe, panels, wake, sound, areaName: areaOf, snap: () => { const un = behind(0), ok = draw(0); un(); if (!ok) return null; const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; }, size: () => ({ vw, vh }), third: () => seat.on, bob: () => bob, route: (a, b) => { const p = nearest(a, b, 6); if (!p) return null; const r = findPath(...(nearest(cam.a, cam.b, 2) || [cam.a, cam.b]), ...p) || (wide([cam.a, cam.b], p) ? [[cam.a, cam.b], p] : null); if (r) mark = { p, t: time }; return r && r.slice(1); } }).catch(e => console.warn('meet', e));
    const h = location.hash.slice(1).split(','), s = W.start; bitmap('g/sky.jpg').then(b => { sky = tex(gl.LINEAR, gl.REPEAT); fill(sky, b); }).catch(() => { });
    const st = from || (h.length >= 4 && (W.levels[h[0]] || W.towers[h[0].split('-')[0]]) ? [h[0], +h[1], +h[2], +h[3]] : s); const p = go(st[0], st[1], st[2], st[3] * D2R, st[4] || 0); ready = true; if (dbgOn) window.dbg = { meet, probe, behind, advance, scoutStep, scout, get helper() { return [helper, gain3]; }, get lead() { return lead; }, where, lifts, tags, get path() { return path; }, get vel() { return vel; }, get liftHere() { return liftHere; }, stick, get sky() { return sky; }, need, near, cam, store, zones, trees, crowd, go, level, choose, nearest, findPath, tap, keys, setGear, openLift, get L() { return L; }, get A() { return { id: main }; }, get B() { return { id: slots.find(s => s.id && s.id !== main)?.id }; }, slots, get out() { return outS; }, rank, get stat() { return stat; }, get busy() { return busy; }, get scale() { return scale; }, W, N, free, ground, sunny, los, set lab(v) { labels = v; }, set hold(v) { ready = !v; }, gl, draw, get eye() { return eye; }, get queue() { return queue; }, lightness: () => stat };
    requestAnimationFrame(frame); await p; treesLoad().catch(e => console.warn(e.message));
  } catch (e) { console.error(e); $('#load').hidden = true; $('#fail').hidden = false; }
})();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); $('#fail').hidden = false; });

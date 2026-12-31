// Time of day, weather and season. The pictures were taken by day; here each surface gets the light of another hour:
// the daylight that the model says fell on it is taken off, and the light of the morning sun, of the sky, of the lamps
// or of a grey rain sky is put on. Heights and lamp light come from two small maps of the site (0.4 m cells).
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const TIMES = ['เช้า', 'กลางวัน', 'กลางคืน'], SEASONS = ['ร้อน', 'ฝน', 'หนาว'], FESTS = ['ไม่มี', 'สงกรานต์', 'คริสต์มาส', 'ปีใหม่', 'วาเลนไทน์'];
const A0 = -140, B0 = -380, CS = .4, GW = 898, GH = 1390;

const NOISE = `float aHs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float aNz(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(aHs(i),aHs(i+vec2(1.,0.)),f.x),mix(aHs(i+vec2(0.,1.)),aHs(i+1.),f.x),f.y); }`;
export const AIR = `
uniform highp sampler2D HT; uniform sampler2D LM; uniform vec4 aM,aI,aF; uniform vec3 aD,aS,aC,aK,aL,aR,aW; uniform float aG,aT; uniform int aH; // aM night, morning, wet, snow; aI room, share of daylight in it, height where a hall is all daylight, windows shine
${NOISE}
vec4 aW_=vec4(-1.,0.,-1.,0.); float aDl=0.; // window here: which one (x,y), kind (-3 none, 0 tower, 1 house, 2 shop), share of glass ; daylight known to have fallen here (1 = full sun)
float aUp(vec2 q,float y,int k){ vec2 g=q-.5,f=fract(g); ivec2 i=clamp(ivec2(floor(g)),ivec2(0),ivec2(${GW - 2},${GH - 2})); vec4 h=vec4(texelFetch(HT,i,0)[k],texelFetch(HT,i+ivec2(1,0),0)[k],texelFetch(HT,i+ivec2(0,1),0)[k],texelFetch(HT,i+ivec2(1,1),0)[k]), s=smoothstep(vec4(-.5),vec4(.1),vec4(y)-h); return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y); }
vec3 aFog(vec3 l,float d){ return mix(aF.rgb,l,exp(-d*aF.w)); }
vec3 air(vec3 c,vec3 z,vec3 n,float d,out float wet,out float snw){ // c what the day picture shows, z place, n outward direction, d distance to the eye
  wet=0.; snw=0.; vec3 l=pow(max(c,0.),vec3(2.2)); if(aI.x>.5){ float k=clamp(aI.y+(1.-aI.y)*smoothstep(aI.z*.35,aI.z,z.y),0.,1.); l=max(l*mix(vec3(1.),aR,k)*mix(vec3(1.),vec3(1.05,1.,.92),aM.x),0.); if(aI.w>0.) l=mix(l,aFog(l,d),aI.w*smoothstep(12.,26.,d)); /* a house seen from the open lies in the same haze as all else */ return pow(l,vec3(.4545)); }
  vec2 ab=vec2(z.x,-z.z), nb=vec2(n.x,-n.z), q=(ab+nb*.6-vec2(${A0}.,${B0}.))/${CS}; bool inn=q.x>1.&&q.y>1.&&q.x<${GW - 2}.&&q.y<${GH - 2}.; float od=1.,sd=1.,sn=1.,g=0.; vec3 m=vec3(0.);
  if(inn){ od=aUp(q,z.y,0); sd=aUp(q,z.y,1); sn=aH==1?sd:aUp(q,z.y,2); g=texelFetch(HT,ivec2(q),0).w; m=texture(LM,q/vec2(${GW}.,${GH}.)).rgb; m*=m*1.2; } else { g=-1.; }
  float up=max(z.y-g,0.), Y=dot(l,vec3(.2126,.7152,.0722)), hs=.62+.38*od, e=.36*hs+.98*sd*max(dot(n,aD),0.); e=max(e,Y/.66); if(aDl>0.) e=max(1.088*pow(aDl,2.2),.03); vec3 al=min(l/e,vec3(.92));
  vec3 E=aK*hs*(.72+.28*n.y)+aC*sn*max(dot(n,aS),0.); float fl=exp(-max(up-3.4,0.)/3.2); E+=m*aL*fl*(n.y>.6?1.:n.y<-.6?.62:.74); if(!inn) E+=aL*.045*exp(-up/14.); E+=(1.-od)*fl*(aM.y*vec3(.150,.140,.122)+aM.x*vec3(.030,.027,.022)+aM.z*vec3(.045,.045,.044)); /* under a roof the lamps are on */
  if(aM.w>0.&&aM.x+aM.y+aM.z<.5) E=vec3(e); l=al*E;
  if(aM.x>0.&&aW_.z>-.5){ float r=aHs(aW_.xy*1.3+3.7),row=aHs(vec2(aW_.y*1.7,floor(aW_.x/40.)+2.3)),sh=aW_.z>1.5?1.:aW_.z>.5?.36:.17+(row<.12?.62:0.),on=mix(step(r,sh),sh,smoothstep(380.,900.,d)); vec3 w0=mix(vec3(1.,.70,.40),vec3(.80,.90,1.),step(aW_.z>.5?.80:.62,aHs(aW_.xy+9.)))*(.11+.22*aHs(aW_.xy+5.))*(aW_.z>1.5?1.7:1.); l=mix(l,l*.5+on*w0*(.75+1.2*Y),clamp(aW_.w,0.,1.)*aM.x); }
  else if(aM.x>0.&&aW_.z>-2.&&aI.w>.5&&abs(n.y)<.3&&up>4.6){ vec2 tn=normalize(vec2(-nb.y,nb.x)+1e-5); float u=dot(ab,tn), v=(z.y-5.9)/3.6, fw=fwidth(u)*.7+fwidth(v); vec2 b=floor(ab/70.+.37), k=vec2(floor(u/3.),floor(v)); float r=aHs(k+b*7.1), row=aHs(vec2(k.y+b.x*3.7,b.y*5.3)), sh=.17+(row<.13?.7:0.), on=step(r,sh); float a=fract(u/1.5), t=fract(v), wn=smoothstep(.03,.09,a)*smoothstep(.97,.91,a)*smoothstep(.2,.27,t)*smoothstep(.88,.8,t); vec3 w0=mix(vec3(1.,.70,.40),vec3(.80,.90,1.),step(.62,aHs(k+b+9.)))*(.10+.20*aHs(k+5.)); float fr=smoothstep(.35,1.2,fw); l+=mix(wn*on*w0,vec3(.95,.76,.54)*.17*sh*.62,fr)*(.55+1.6*Y)*aM.x; }
  float fa=smoothstep(.55,.85,n.y); if(aM.w>0.){ float t=aNz(z.xz*.8)*.55+aNz(z.xz*3.3)*.3+aNz(z.xz*11.)*.15, op=inn?aUp(q,z.y+.25,3)*(.45+.55*od):1.; snw=smoothstep(.35,.75,n.y)*op*smoothstep(.16,.42,t+.12)*aM.w; vec3 w1=vec3(.80,.86,.95)*(.86+.18*t)*(1.+.7*aM.x); l=mix(l,w1*E,snw); }
  if(aM.z>0.){ float op=inn?aUp(q,z.y+.15,3):1.; wet=fa*op*aM.z; l*=1.-.42*wet; }
  return pow(max(aFog(l,d),0.),vec3(.4545)); }
vec3 airLeaf(vec3 c,vec3 z,float d,float r,float top){ // leaves have no clear side: half shade by day, lamps from below at night
  vec3 l=pow(max(c,0.),vec3(2.2)); if(aI.x>.5) return pow(max(l*mix(vec3(1.),aR,clamp(aI.y+(1.-aI.y)*smoothstep(aI.z*.35,aI.z,z.y),0.,1.))*mix(vec3(1.),vec3(1.05,1.,.92),aM.x),0.),vec3(.4545)); /* pot plants keep the light of their room */ vec2 q=(vec2(z.x,-z.z)-vec2(${A0}.,${B0}.))/${CS}; bool inn=q.x>1.&&q.y>1.&&q.x<${GW - 2}.&&q.y<${GH - 2}.; float g=-1.,sn=1.; vec3 m=vec3(0.); if(inn){ g=texelFetch(HT,ivec2(q),0).w; m=texture(LM,q/vec2(${GW}.,${GH}.)).rgb; m*=m*1.2; if(aH==2) sn=.35+.65*aUp(q,z.y+3.,2); }
  float up=max(z.y-g,0.); vec3 E=aK*1.15+aC*sn*.42+m*aL*(.30+.75*exp(-up/5.))*exp(-max(up-7.,0.)/9.); if(aM.w>0.&&aM.x+aM.y+aM.z<.5) E=vec3(.62); l*=E/.62; l=mix(l,vec3(dot(l,vec3(.25,.6,.15)))*vec3(.92,1.,.96),.30*aM.z)*(1.-.34*aM.z); if(aM.w>0.&&r>=0.){ float t=aNz(z.xz*1.3+z.y*.7)*.45+aNz(z.zy*4.1+z.x*2.3)*.30+aNz(z.xy*13.+z.z*9.)*.25, k=smoothstep(.50,.66,t+.34*top-.06)*aM.w; l=mix(l,vec3(.80,.86,.95)*E*(.70+.9*min(dot(c,vec3(.33)),.5)),k*.92); } return pow(max(aFog(l,d),0.),vec3(.4545)); }
`;
const SKY = `uniform vec3 aX; uniform sampler2D SK; // which sky: night, morning, rain
${NOISE}
vec3 heaven(vec3 d,float t){ vec2 u=vec2(fract(.5-atan(-d.z,d.x)/6.28318531),clamp(1.-asin(clamp(d.y,0.,1.))/1.5707963,.001,.999)); vec3 s=pow(textureLod(SK,u,0.).rgb,vec3(2.2)); float h=max(d.y,0.), cl=smoothstep(.45,.95,s.r/max(s.b,.02)), Y=dot(s,vec3(.21,.72,.07)); vec3 o=s;
  if(aX.x>.5){ vec3 b=mix(vec3(.052,.040,.044),vec3(.0065,.010,.026),smoothstep(0.,.42,h)); b+=cl*(.35+.9*Y)*mix(vec3(.050,.036,.038),vec3(.013,.014,.022),smoothstep(0.,.5,h)); vec3 q=d*150., c=floor(q); float r=aHs(c.xy+c.z*17.3), k=length(fract(q)-.5-.3*vec3(aHs(c.yz)-.5,aHs(c.zx)-.5,aHs(c.xy+3.)-.5)); b+=step(.9955,r)*smoothstep(.16,.02,k)*(.45+.55*sin(t*2.1+r*900.))*(1.-.85*cl)*smoothstep(.05,.3,h)*vec3(.75,.82,1.); vec3 mo=normalize(vec3(-.36,.62,-.46)); float a=dot(d,mo); b+=vec3(1.,.96,.86)*(smoothstep(.99984,.99989,a)*(.80+.2*aNz(d.xy*260.))+.055*pow(max(a,0.),900.)+.016*pow(max(a,0.),60.)); o=b; }
  else if(aX.y>.5){ vec3 su=normalize(vec3(.5133,.2588,.8183)); float a=max(dot(d,su),0.); vec3 b=mix(vec3(1.02,.62,.36),vec3(.20,.33,.58),smoothstep(0.,.55,h+.08)); b=mix(b,vec3(.62,.50,.50),.45*smoothstep(.5,0.,h)*(1.-a)); b=mix(b,mix(vec3(.95,.62,.46),vec3(.50,.47,.52),smoothstep(0.,.6,h))*(.55+.9*Y),cl*.75); b+=vec3(1.25,.80,.42)*(.9*pow(a,900.)+.28*pow(a,24.)+.12*pow(a,4.)); o=b*.86; }
  else if(aX.z>.5){ float n=aNz(d.xz/(h+.22)*1.1+t*.012)*.6+aNz(d.xz/(h+.22)*2.9-t*.02)*.4; o=mix(vec3(.40,.43,.46),vec3(.235,.26,.30),smoothstep(.25,.8,n))*(.86+.3*smoothstep(.6,0.,h)); }
  return pow(max(o,0.),vec3(.4545)); }`;
const FS_SKY = O => `#version 300 es
precision highp float; ${O} uniform mat3 R; uniform vec2 F; uniform float hot,aT; in vec2 q; layout(location=0) out vec4 o; ${SKY}
void main(){ vec3 d=normalize(R*vec3(q*F,-1.)); o=fin(heaven(d,aT)); }`;
const VS_FULL = `#version 300 es
out vec2 q; void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(q,1.,1.); }`;
// the surroundings of a picture in the light of this hour, for reflections, for people and for the eye
const FS_ENV = (P, LA, LK) => `#version 300 es
precision highp float; precision highp int; uniform sampler2D E; uniform highp sampler2D D; uniform vec4 np; uniform vec3 ga; uniform vec2 sz; layout(location=0) out vec4 o; ${AIR} ${SKY.replace(NOISE, '')}
float dec(vec3 t){ return (floor(t.r*255.+.5)*256.+floor(t.g*255.+.5))/65528.; }
void main(){ vec2 u=gl_FragCoord.xy/sz; float al=np.w-(u.x-.5)*6.28318531, ph=(.5-u.y)*3.14159265; vec3 d=vec3(cos(ph)*cos(al),sin(ph),-cos(ph)*sin(al)); ivec2 S=textureSize(D,0); float r=exp(dec(texelFetch(D,clamp(ivec2(u*vec2(S)),ivec2(0),S-1),0).rgb)/${LK}+${LA}); vec3 c=textureLod(E,u,0.).rgb*ga;
  if(r>2500.&&d.y>0.){ o=vec4(heaven(d,0.),1.); return; } vec3 w=d*r, n=cross(dFdx(w),dFdy(w)); float ln=length(n); n=ln>1e-9?n/ln:vec3(0.,1.,0.); if(dot(n,d)>0.) n=-n; float a,b; o=vec4(air(c,np.xyz+w,n,r,a,b),1.); }`;
// lights that glow: lamps, head lights, light on the road, sparks
const VS_Z = `#version 300 es
precision highp float; layout(location=0) in vec2 p; layout(location=1) in vec4 I; layout(location=2) in vec4 C; layout(location=3) in vec4 K; uniform mat4 M; uniform vec3 camW,rt,upv; uniform float pxa; out vec2 q; flat out vec4 c; flat out float kd;
void main(){ q=p; kd=K.z; vec3 z=vec3(I.x,I.z,-I.y); float d=length(z-camW); float sx=I.w, sy=C.w; if(K.z<.5){ float mn=d*pxa*1.1; sx=max(sx,mn); sy=max(sy,mn); z+=(rt*p.x*sx+upv*p.y*sy)+normalize(camW-z)*min(.25,d*.2); } else { float s=sin(K.x),k=cos(K.x); vec2 l=p*vec2(sx,sy); z+=vec3(l.x*k-l.y*s,K.y,-(l.x*s+l.y*k)); } c=vec4(C.rgb,1.); gl_Position=M*vec4(z-camW,1.); }`;
const FS_Z = `#version 300 es
precision highp float; in vec2 q; flat in vec4 c; flat in float kd; uniform float dim; layout(location=0) out vec4 o; void main(){ float d=dot(q,q); if(d>1.) discard; float k; if(kd<.5) k=exp(-d*7.)*.75+exp(-d*60.)*.9; else if(kd<1.5) k=pow(1.-d,1.6); else { float x=q.x*.5+.5; k=smoothstep(0.,.18,x)*pow(1.-x,1.3)*exp(-q.y*q.y*5.)*1.5; } k*=1.-smoothstep(.8,1.,d); o=vec4(c.rgb*k*dim,0.); }`;
// rain, snow, petals and leaves: every drop is worked out on the graphics chip from its number and the time
const VS_R = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec2 p; layout(location=1) in vec4 S; uniform highp sampler2D HT; uniform mat4 M; uniform vec3 camW,rt,upv; uniform float t,pxa; uniform int kd; uniform vec4 wd; out vec2 q; flat out vec4 c;
float hs(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ q=p; vec4 o=vec4(2.,2.,2.,1.); c=vec4(0.); gl_Position=o; float n=S.w*977.;
  if(kd==1){ float k=t*(1.6+S.z)+S.w*31., i=floor(k), f=fract(k); vec2 a=vec2(hs(i*1.7+n),hs(i*2.3+n+5.)); float r=.8+13.*sqrt(a.x), h=a.y*6.2832; vec2 g=vec2(camW.x,-camW.z)+r*vec2(cos(h),sin(h)); ivec2 j=ivec2((g-vec2(${A0}.,${B0}.))/${CS}); if(j.x<0||j.y<0||j.x>=${GW}||j.y>=${GH}) return; vec4 H=texelFetch(HT,j,0); if(H.w>camW.y+1.) return; float s=.015+.075*f; vec3 z=vec3(g.x+p.x*s,H.w+.012,-(g.y+p.y*s)); c=vec4(.75,.80,.86,.34*(1.-f)*smoothstep(14.,6.,r)); gl_Position=M*vec4(z-camW,1.); return; }
  vec3 bx=kd==0?vec3(22.,13.,22.):kd==2?vec3(26.,13.,26.):vec3(34.,11.,34.); float sp=.75+.5*S.w; vec3 v=kd==0?vec3(wd.x,-9.2,wd.y):kd==2?vec3(wd.x*.45,-1.05,wd.y*.45):vec3(wd.x*.6,-.62,wd.y*.6); vec3 z=S.xyz*bx+v*t*sp; if(kd>=2) z+=vec3(sin(t*(.7+S.x)+n)*.35,0.,cos(t*(.6+S.y)+n*1.3)*.35)*(kd==2?1.:1.8); vec3 ce=camW+vec3(0.,2.6,0.); z=ce+mod(z-ce+bx*.5,bx)-bx*.5; vec2 g=vec2(z.x,-z.z); ivec2 j=ivec2((g-vec2(${A0}.,${B0}.))/${CS}); if(j.x>=0&&j.y>=0&&j.x<${GW}&&j.y<${GH}){ float h=texelFetch(HT,j,0).w; if(z.y<h-.05) return; } else if(z.y<-3.) return;
  vec3 e=z-camW; float d=length(e); if(d<.5) return; float fa=smoothstep(bx.x*.5,bx.x*.36,length(e.xz))*smoothstep(.5,1.4,d); if(kd==0){ vec3 u=normalize(v), s=normalize(cross(u,e)); float w=max(.0011,d*pxa*.55); z+=s*p.x*w+u*p.y*(.10+.07*S.x); c=vec4(.74,.79,.86,.46*fa*smoothstep(1.0,3.2,d)*min(1.,.0024/(d*pxa*.55)+.30)); }
  else if(kd==2){ float s=max(.011+.013*S.x,d*pxa*1.15); z+=(rt*p.x+upv*p.y)*s; c=vec4(.96,.98,1.,.92*fa); }
  else { float a=t*(1.3+2.*S.x)+n, b=t*(.9+S.y)+n*2.; vec3 u=normalize(vec3(cos(a),.6*sin(b),sin(a))), w=normalize(cross(u,vec3(sin(b),.4,cos(b)))); float s=max(kd==4?.055:.024,d*pxa*1.1)*(.7+.6*S.x); z+=(u*p.x*(kd==4?.72:.8)+w*p.y)*s; c=vec4(kd==3?mix(vec3(.93,.46,.60),vec3(.99,.78,.84),S.x):kd==4?mix(vec3(.30,.33,.10),vec3(.56,.40,.13),S.x):kd==5?mix(vec3(.98,.80,.16),vec3(1.,.90,.42),S.x):mix(vec3(.75,.06,.14),vec3(.92,.20,.30),S.x),fa); }
  gl_Position=M*vec4(z-camW,1.); }`;
const FS_R = O => `#version 300 es
precision highp float; precision highp int; ${O} uniform int kd; uniform vec3 lt; in vec2 q; flat in vec4 c; layout(location=0) out vec4 o; void main(){ float d=length(q), a=c.a; if(kd==0) a*=1.-abs(q.x)*.6; else if(kd==1){ a*=smoothstep(1.,.86,d)*smoothstep(.55,.8,d); } else if(kd==2) a*=smoothstep(1.,.25,d); else { float y=q.y*.5+.5, w=kd==4?.95*sqrt(max(y,0.))*(1.-.75*y*y):.92*sqrt(max(1.-q.y*q.y,0.)); if(abs(q.x)>w) discard; a*=1.; } if(a<.01) discard; vec3 k=kd>=3?c.rgb*(.72+.28*(1.-abs(q.x)))*(kd==4?1.+.45*smoothstep(.11,.03,abs(q.x)):1.)*lt:c.rgb*lt; o=vec4(fin(k).rgb*a,a); }`;

let X = null, gl = null, W = null, ready = null, HT = null, LM = null, P = {}, H = null, La = null, seeds = null, glow = null, one = null, fbo = null, tiny = null;
const state = { t: 1, q: 2, f: 0 }; let key = '', lampList = [];
const cell = (a, b) => { const i = Math.floor((a - A0) / CS), j = Math.floor((b - B0) / CS); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
export const air = {
  state, on: false, ok: false,
  get night() { return state.t === 2; }, get dawn() { return state.t === 0; }, get rain() { return state.q === 1; }, get snow() { return state.f === 2; }, get key() { return key; },
  init(x) { X = x; gl = x.gl; W = x.W; },
  /** change hour, season or festival; loads the two maps when they are needed for the first time */
  async set(s) { Object.assign(state, s); const need = state.t !== 1 || state.q === 1 || state.f === 2; key = [state.t, state.q === 1 ? 1 : 0, state.f === 2 ? 1 : 0].join(''); if (!need && !P.R) { this.on = false; if (state.q !== 1) load().catch(() => { }); return; } try { await load(); this.on = state.t !== 1 || state.q === 1 || state.f === 2; } catch (e) { this.on = false; console.warn('air', e.message); } },
  load: () => load(), get height() { return H; },
  /** 1 under the open sky, 0 below a roof */
  open(a, b, z) { if (!H) return 1; const i = cell(a, b); return i < 0 ? 1 : z > H[i * 4] - .6 ? 1 : 0; },
  groundAt(a, b) { const i = H ? cell(a, b) : -1; return i < 0 ? null : H[i * 4 + 3]; },
  /** direct light on a person or a car: sun of this hour or the nearest lamps, 0..1 */
  at(a, b, z, day = 0) { if (!this.on || !H) return day; const i = cell(a, b); if (i < 0) return state.t === 2 ? .12 : state.q === 1 ? 0 : 1; if (state.t === 2) { const k = i * 4; return clamp((La[k] * .3 + La[k + 1] * .59 + La[k + 2] * .11) / .42, 0, 1); } if (state.q === 1) return 0; if (state.t === 0) return z + 1 > H[i * 4 + 2] ? 1 : 0; return day; },
  /** the head of a wall program with the light of the hour in it */
  shaded: s => s.replace('float rip(vec2 p)', AIR + ' float rip(vec2 p)').replace('vec3(.30,.345,.215)', 'vec3(.30,.345,.215)*aW').replace('500.)*.7', '500.)*.7*aG').replace('return o/max(s,1e-6); }', 'return o/max(s,1e-6)*(aI.x>.5?vec3(1.):mix(vec3(1.),vec3(.055,.065,.095),aM.x)*mix(vec3(1.),vec3(.95,.74,.58),aM.y)*mix(1.,.55,aM.z)); }'),
  /** the program of a surface that knows the light of this hour */
  programs({ prog, VS_W, FS_W, VS_T, FS_T, OUTC }) {
    P.src = () => { if (P.W) return; const w = FS_W.replace('float rip(vec2 p)', AIR + ' float rip(vec2 p)').replace('vec3(.30,.345,.215)', 'vec3(.30,.345,.215)*aW').replace('500.)*.7', '500.)*.7*aG').replace('return o/max(s,1e-6); }', 'return o/max(s,1e-6)*(aI.x>.5?vec3(1.):mix(vec3(1.),vec3(.055,.065,.095),aM.x)*mix(vec3(1.),vec3(.95,.74,.58),aM.y)*mix(1.,.55,aM.z)); }').replace(/o=fin\(c\); }\s*$/, `if(dot(n,w)>0.) n=-n; float wt0,sn0; vec3 c0=c; aW_=wn_; aDl=dl_; c=air(c,z,n,rc,wt0,sn0); if(tn>0.){ if(aM.x>.5) c+=townlamps()*tn*exp(-rc*.0012); if(aM.w>0.) c*=mix(1.,.66+.40*smoothstep(.12,.62,dot(c0,vec3(.33))),tn*exp(-rc*.0016)); } wt0*=smoothstep(240.,90.,rc); if(wt0>.02){ float rp=1./(1.+rc*.07); vec3 v=w/rc; float pd=smoothstep(.42,.60,aNz(z.xz*.33)*.7+aNz(z.xz*1.7)*.3), h0=nzt(z.xz*.9+vec2(aT*.13,-aT*.11)).r-.5, h1=nzt(z.zx*.8-vec2(aT*.12,aT*.09)).r-.5; vec3 m=normalize(vec3(h0*mix(.22,.05,pd)*rp,1.,h1*mix(.22,.05,pd)*rp)), r=reflect(v,m); r.y=abs(r.y); float fr=.03+.72*pow(1.-max(dot(-v,m),0.),4.); c=mix(c,textureLod(EV,eqr(r,ey),mix(3.6,.8,pd)).rgb*ge,clamp(fr*mix(.45,1.,pd)*wt0,0.,.85)); } o=fin(c); }`); P.W = prog(VS_W, w);
      P.T = prog(VS_T, FS_T.replace('float h2(vec2 p)', `uniform vec3 camA; ${AIR} float h2(vec2 p)`).replace('o=fin(c*sh);', 'o=fin(airLeaf(c*sh,w+camA,length(w),lf>.9?e.z:-1.,lf>.9?normalize(w-dm.xyz+vec3(0.,1e-3,0.)).y:0.));')); P.S = prog(VS_FULL, FS_SKY(OUTC)); const LA = Math.log(.25), LZ = Math.log(3000); P.E = prog(VS_FULL, FS_ENV('', LA.toFixed(6), (1 / (LZ - LA)).toFixed(6)));
      P.Z = prog(VS_Z, FS_Z); P.R = prog(VS_R, FS_R(OUTC)); };
  },
  get W() { return P.W; }, get T() { return P.T; }, get S() { return P.S; },
  /** values shared by all surfaces of a frame */
  put(u, cam, cy) {
    if (cy) { const o = this.open(cam.a, cam.b, cy); this.eo = this.eo === undefined || X.calm ? o : this.eo + (o - this.eo) * .05; } if (!u.HT) return; X.bind(u.HT, HT, 13); X.bind(u.LM, LM, 14); const n = state.t === 2, d = state.t === 0, r = state.q === 1, D = W.sun, S = light();
    gl.uniform4f(u.aM, n ? 1 : 0, d ? 1 : 0, r ? 1 : state.f === 1 ? .0 : 0, state.f === 2 ? 1 : 0); gl.uniform3f(u.aD, D[0], D[2], -D[1]); gl.uniform3fv(u.aS, S.dir); gl.uniform3fv(u.aC, S.sun); gl.uniform3fv(u.aK, S.sky); gl.uniform3fv(u.aL, S.lamp); if (u.aR) gl.uniform3fv(u.aR, S.room); if (u.aW) gl.uniform3fv(u.aW, S.water); if (u.aG) gl.uniform1f(u.aG, n ? 0 : r ? 0 : 1); if (u.aT) gl.uniform1f(u.aT, X.calm ? 0 : X.time()); if (u.aH) gl.uniform1i(u.aH, d ? 2 : 1); gl.uniform4f(u.aF, ...S.fog); if (u.camA) gl.uniform3f(u.camA, cam.a, cy, -cam.b); if (u.aI) gl.uniform4f(u.aI, 0, 0, 1, 1);
  },
  /** rooms keep their lamps; how much of their light is daylight differs */
  zone(u, z) { if (!u.aI) return; const k = { x: null, c: null, h: [.30, 26], w: [.34, 30], e: [.30, 30], k: [.18, 60], m: [.12, 60], u: [.05, 60], r: [.35, 60], t: [.4, 60] }[z]; if (k === null) gl.uniform4f(u.aI, 0, 0, 1, 1); else gl.uniform4f(u.aI, 1, (k || [.30, 90])[0], (k || [.30, 90])[1], this.eo || 0); },
  get light() { return light(); },
  sky(u) { if (u.aX) gl.uniform3f(u.aX, state.t === 2 ? 1 : 0, state.t === 0 && state.q !== 1 ? 1 : 0, state.q === 1 && state.t !== 2 ? 1 : 0); if (u.aT) gl.uniform1f(u.aT, X.calm ? 0 : X.time()); },
  /** surroundings of picture s in this light: { E, sh, lum } ; made once per picture and hour */
  env(s, node, inside, p, sky, make) {
    if (!this.on || !s?.ok || !P.E) return s; if (s.air === key) return s.An; if (!make) return s.An || s; const w = 512, h = 256; fbo ||= gl.createFramebuffer(); s.En ||= (() => { const t = X.tex(gl.LINEAR, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; })();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.En, 0); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.bindVertexArray(null); gl.useProgram(P.E.p); const u = P.E.u; X.bind(u.E, s.E, 0); X.bind(u.D, s.D, 1); X.bind(u.SK, sky, 2); gl.uniform4f(u.np, p[0], p[2], -p[1], node.y); gl.uniform3fv(u.ga, node.g || [1, 1, 1]); gl.uniform2f(u.sz, w, h); this.put(u, { a: 0, b: 0 }, 0); this.sky(u); if (inside) gl.uniform4f(u.aI, 1, .3, 26, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, s.En); gl.generateMipmap(gl.TEXTURE_2D);
    tiny ||= (() => { const t = X.tex(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; })(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tiny, 0); gl.viewport(0, 0, 64, 32); gl.useProgram(P.C.p); X.bind(P.C.u.S, s.En, 0); gl.uniform2f(P.C.u.sz, 64, 32); gl.drawArrays(gl.TRIANGLES, 0, 3); const d = new Uint8Array(64 * 32 * 4); gl.readPixels(0, 0, 64, 32, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const lum = new Float32Array(2048), sh = new Float32Array(27), PI = Math.PI; for (let y = 0; y < 32; y++) { const ph = (.5 - (y + .5) / 32) * PI, cs = Math.cos(ph), sn = Math.sin(ph), dw = cs * (PI / 32) * (TAU / 64); for (let i = 0; i < 64; i++) { const j = (y * 64 + i) * 4, al = node.y - ((i + .5) / 64 - .5) * TAU, X_ = cs * Math.cos(al), Y = sn, Z = -cs * Math.sin(al); lum[y * 64 + i] = (d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114) / 255; const b = [.282095, .488603 * Y, .488603 * Z, .488603 * X_, 1.092548 * X_ * Y, 1.092548 * Y * Z, .315392 * (3 * Z * Z - 1), 1.092548 * X_ * Z, .546274 * (X_ * X_ - Y * Y)]; for (let q = 0; q < 3; q++) { const v = Math.pow(d[j + q] / 255, 2.2) * dw; for (let k = 0; k < 9; k++) sh[k * 3 + q] += v * b[k]; } } }
    s.An = { ...s, E: s.En, sh, lum, ok: true, day: s }; s.air = key; return s.An;
  },
  /** glowing points; list of [a, b, z, half width, r, g, b, half height, turn, lift, kind] */
  glow(list, M, bs, cam, cy, dim, pxa) {
    if (!list.length || !P.Z) return; const n = Math.min(list.length, 1600); one ||= X.vbo(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); if (!glow) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, one); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, 1600 * 48, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindVertexArray(null); glow = { v, b, d: new Float32Array(1600 * 12) }; }
    const d = glow.d; for (let i = 0; i < n; i++) { const q = list[i], k = i * 12; for (let j = 0; j < 11; j++) d[k + j] = q[j] || 0; } gl.useProgram(P.Z.p); const u = P.Z.u; gl.uniformMatrix4fv(u.M, false, M); gl.uniform3f(u.camW, cam.a, cy, -cam.b); gl.uniform3fv(u.rt, bs.r); gl.uniform3fv(u.upv, bs.u); gl.uniform1f(u.dim, dim); gl.uniform1f(u.pxa, pxa); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(glow.v); gl.bindBuffer(gl.ARRAY_BUFFER, glow.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, n * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  },
  lamps(cam, list, small) { if (state.t !== 2) return; for (const q of lampList) { const d = Math.hypot(q[0] - cam.a, q[1] - cam.b); if (d > 260) continue; const s = q[3] === 0 ? .62 : q[3] === 1 ? .85 : .34, k = q[3] === 2 ? .7 : 1; list.push([q[0], q[1], q[2], s, 1.1 * k, .86 * k, .60 * k, s, 0, 0, 0]); } },
  /** rain, snow, petals, leaves in the air round the visitor */
  fall(M, bs, cam, cy, outdoors, com, pxa) {
    const kinds = []; if (!P.R || !outdoors) return; if (state.q === 1) kinds.push([0, X.small ? 3200 : 5200], [1, X.small ? 160 : 320]); if (state.f === 2) kinds.push([2, X.small ? 1500 : 3400]); if (state.f === 4) kinds.push([6, X.small ? 90 : 170]); else if (state.q === 0) kinds.push([state.f === 1 ? 5 : 3, X.small ? 70 : 130]); else if (state.q === 2 && state.f !== 2) kinds.push([4, X.small ? 26 : 48]); if (!kinds.length) return;
    const u = com(P.R, M); X.bind(u.HT, HT, 13); gl.uniform3fv(u.rt, bs.r); gl.uniform3fv(u.upv, bs.u); gl.uniform1f(u.t, X.calm ? 0 : X.time()); gl.uniform1f(u.pxa, pxa); gl.uniform4f(u.wd, .8, .35, 0, 0); const L = light(), k = state.t === 2 ? .34 : state.t === 0 ? .85 : 1; gl.uniform3f(u.lt, k * (state.t === 0 ? 1.08 : 1), k, k * (state.t === 2 ? 1.12 : 1)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(seeds.v); for (const [kd, n] of kinds) { gl.uniform1i(u.kd, kd); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }
};
function light() { // linear light: direction and strength of the sun or moon, of the sky, of the lamps, daylight left in rooms, haze
  const n = state.t === 2, d = state.t === 0, r = state.q === 1, D = W.sun, day = [D[0], D[2], -D[1]];
  if (n) return { dir: [-.36, .62, -.46].map(v => v / .852), sun: r ? [0, 0, 0] : [.012, .015, .022], sky: r ? [.022, .024, .030] : [.017, .021, .036], lamp: [1.25, 1.05, .80], room: [.045, .055, .085], water: [.05, .10, .12], fog: r ? [.020, .021, .026, .006] : [.018, .018, .026, .0012], people: { dir: [.22, .93, .29], sun: [1.15, .92, .66], amb: 1.5 } };
  if (d) return r ? { dir: [.5133, .2588, .8183], sun: [0, 0, 0], sky: [.30, .33, .38], lamp: [.35, .28, .2], room: [.55, .58, .64], water: [.6, .6, .6], fog: [.30, .33, .37, .0045], people: { dir: day, sun: [0, 0, 0], amb: 1.5 } } : { dir: [.5133, .2588, .8183], sun: [2.05, 1.16, .55], sky: [.185, .20, .265], lamp: [.16, .13, .09], room: [.86, .72, .58], water: [.65, .55, .46], fog: [.60, .42, .33, .0011], people: { dir: [.5133, .2588, .8183], sun: [1.75, 1.12, .62], amb: 1.55 } };
  if (r) return { dir: day, sun: [0, 0, 0], sky: [.47, .51, .57], lamp: [.12, .1, .07], room: [.62, .66, .72], water: [.75, .75, .75], fog: [.36, .39, .43, .0028], people: { dir: day, sun: [0, 0, 0], amb: 1.6 } };
  return { dir: day, sun: [.98, .98, .98], sky: [.36, .36, .36], lamp: [0, 0, 0], room: [1, 1, 1], water: [1, 1, 1], fog: [.6, .66, .74, .0007], people: { dir: day, sun: [1.55, 1.46, 1.3], amb: 1.6 } };
}
function load() {
  return ready ||= (async () => {
    const RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, [b, l, j] = await Promise.all([X.bitmap('g/air.webp', RAW), X.bitmap('g/lamps.webp', RAW), X.json('data/air.json')]); lampList = j.lamps;
    { const d = X.pixels(b), w = b.width; H = new Float32Array(GW * GH * 4); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const o = (y * GW + x) * 4; for (let s = 0; s < 2; s++) { const i = (y * w + x + s * GW) * 4, r = d[i], g = d[i + 1], c = d[i + 2]; H[o + s * 2] = ((r << 4) | (g >> 4)) / 20 - 10; H[o + s * 2 + 1] = (((g & 15) << 8) | c) / 20 - 10; } } }
    { const d = X.pixels(l); La = new Float32Array(GW * GH * 4); for (let i = 0; i < d.length; i++) { const v = d[i] / 255; La[i] = v * v * 1.2; } }
    HT = X.tex(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.FLOAT, H); LM = X.tex(gl.LINEAR); X.fill(LM, l, gl.RGB8, gl.RGB); b.close?.(); l.close?.(); P.src(); P.C = X.prog(VS_FULL, `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 sz; layout(location=0) out vec4 o; void main(){ o=vec4(textureLod(S,gl_FragCoord.xy/sz,3.).rgb,1.); }`);
    one ||= X.vbo(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); const N = 5400, a = new Float32Array(N * 4); let q = 77; for (let i = 0; i < a.length; i++) a[i] = (q = (q * 16807) % 2147483647) / 2147483647; const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, one); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); X.vbo(a); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); seeds = { v }; air.ok = true;
  })().catch(e => { ready = null; throw e; });
}

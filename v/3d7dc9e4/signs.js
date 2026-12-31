// Every sign of the model, written with real letters, so they stay sharp from any distance and in any light. Inside, the pictures carry no letters
// and only the words are set (kind 1); outside, the wall beside a sign is drawn over the letters of the older pictures first (kind 0).
// Letters: IBM Plex Sans Thai Looped (SIL OFL 1.1).
const S = 84, AW = 2048, PAD = 10; const clamp = (x, a, b) => Math.min(b, Math.max(a, x)); let X = null, D = null, P = null, TY = null, face = null, sets = new Map();
/** Every word of the world is kept as outlines, set once when the model was made (v13/type.py). A device only fills them in: no font to wait for and no text to measure,
    because an iPhone gives a Thai line in a loaded font no width, so that a line in the middle ran off its board. */
export const letters = () => face ||= (async () => { const j = await X.json('data/type.json'); TY = { g: j.g.map(d => new Path2D(d)), w: j.w, p: j.p, u: j.u }; return true; })().catch(e => { console.warn('letters', e.message); face = null; return false; });
/** a line for the size 1: [advance, left, top, right, bottom of its ink, glyphs]; numbers are put together from digits */
export function line(t) {
  if (!TY) return null; const w = TY.w[t]; if (w) return w; const b = [1e9, 1e9, -1e9, -1e9], L = []; let a = 0; for (const c of t) { const q = TY.w[c]; if (!q) { console.warn('no letters for', t); return null; } for (let i = 0; i < q[5].length; i += 3) L.push(q[5][i], q[5][i + 1] + a, q[5][i + 2]); b[0] = Math.min(b[0], q[1] + a); b[1] = Math.min(b[1], q[2]); b[2] = Math.max(b[2], q[3] + a); b[3] = Math.max(b[3], q[4]); a += q[0]; } return TY.w[t] = [a, ...b, L];
}
/** writes a line that starts at x0 on the base line y0, z high; wide: the breadth of an outline instead of a filling */
export function write(x, t, x0, y0, z, wide = 0) { const w = line(t); if (!w) return; const k = z / TY.u, G = w[5]; x.save(); x.translate(x0, y0); x.scale(k, k); if (wide) x.lineWidth = wide / k; let u = 0, v = 0; for (let i = 0; i < G.length; i += 3) { x.translate(G[i + 1] - u, G[i + 2] - v); u = G[i + 1]; v = G[i + 2]; if (wide) x.stroke(TY.g[G[i]]); else x.fill(TY.g[G[i]]); } x.restore(); }
/** the same with the ink of the line in the middle of cx */
export function middle(x, t, cx, y0, z, wide = 0) { const w = line(t); if (w) write(x, t, cx - (w[1] + w[3]) / 2 * z / TY.u, y0, z, wide); }
export const plate = t => TY?.p[t];
/** Somebody's own words in a font of the device, on a picture to keep: measured by the ink they really leave, then put in the middle. font(size) gives the CSS font. */
let tray = null; export function ink(font, t) { const E = 48; tray ||= document.createElement('canvas'); tray.width = Math.min(4000, Math.ceil(t.length * E * 1.15) + E * 3); tray.height = E * 3; const x = tray.getContext('2d', { willReadFrequently: true }), w = tray.width, h = tray.height; x.font = font(E); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; x.fillText(t, E, E * 1.9); const q = x.getImageData(0, 0, w, h).data; let l = w, r = -1; for (let i = 3, n = 0; i < q.length; i += 4, n++) if (q[i] > 60) { const c = n % w; if (c < l) l = c; if (c > r) r = c; } tray.width = 1; return r < 0 ? [0, 0] : [(l - E) / E, (r + 1 - E) / E]; }
export function centred(x, t, cx, y, z, font, max = 1e9, least = 18) { const [l, r] = ink(font, t); if (r <= l) return; z = Math.max(least, Math.min(z, max / (r - l))); x.font = font(z); x.textAlign = 'left'; x.fillText(t, cx - (l + r) / 2 * z, y); }
const lum = c => { const f = c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return f[0] * .2126 + f[1] * .7152 + f[2] * .0722; }, ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** the colour of the words, moved away from the colour of the wall until it can be read well */
function clear(f, b, big) { const want = big ? 2.9 : 4.2, up = lum(f) > lum(b) ? 1.05 / (lum(b) + .05) >= want : (lum(b) + .05) / .05 < want; let c = f; for (let i = 0; i < 16 && ratio(up ? c.map(v => v * .93) : c, b) < want; i++) c = c.map(v => up ? v + (1 - v) * .22 : v * .82); return c; }
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* one picture with all words of a floor, and the place of every sign */
async function build(key, zones) {
  if (!await letters()) return null; const L = D.s.filter(s => zones.includes(s[0])), words = [...new Set(L.map(s => s[1]))].filter(line), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), T = new Map(), e = S / TY.u; let u = 0, v = 0; const H = Math.ceil(S * 1.62);
  for (const w of words) { const m = line(w), W = Math.ceil(m[0] * e) + PAD * 2; if (u + W > AW) { u = 0; v += H; } T.set(w, { u, v, W, a: -m[2] * e, d: m[4] * e, l: -m[1] * e, r: m[3] * e }); u += W; }
  const AH = v + H; c.width = AW; c.height = AH; x.fillStyle = '#fff'; for (const [w, t] of T) { t.y = t.v + Math.round(S * 1.16); write(x, w, t.u + PAD, t.y, S); }
  const q = x.getImageData(0, 0, AW, AH).data, R = new Uint8Array(AW * AH); for (let i = 0; i < R.length; i++) R[i] = q[i * 4 + 3]; c.width = c.height = 1;
  const { gl } = X, t = X.tex(gl.LINEAR, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, AW, AH, 0, gl.RED, gl.UNSIGNED_BYTE, R); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); const an = X.aniso(); if (an) gl.texParameterf(gl.TEXTURE_2D, an[0], an[1]);
  const F = D.f.map(lin), V = [], O = [];
  for (const [z, w, a, b, h, nx, ny, sw, sh, mode, m0, f, base, oL, oR, o] of L) { // o.B: a board of its own [width, height, middle]; o.t: words only
    const t = T.get(w); if (!t) continue; const iw = t.r + t.l, ih = t.a + t.d, far = Math.max(Math.abs(oL), Math.abs(oR)), m = m0 + (far > .03 ? far * .8 : 0), side = mode === 0, Q = o?.B, hw = Q ? Q[0] / 2 : o?.t ? sw / 2 + .03 : side ? sw / 2 + m : sw * .53 + .05, hh = Q ? Q[1] / 2 : o?.t ? sh * .72 : side ? sh * .66 + far * .4 : sh / 2 + m, dy = Q ? h - Q[2] : 0, dx = o?.x || 0, k = Q ? Math.min((o.w || Q[0] - .16) / iw, sh * (o.n ? 1.02 : 1.16) / ih) : o?.t ? Math.min(sw * (sw > 1.9 ? .93 : 1.04) / iw, sh * 1.18 / ih) : Math.min((side ? sw + m * .9 : sw * 1.02) / iw, sh * 1.12 / ih), U = [-ny, nx], cy = Q ? Q[2] : h, R0 = o?.r || 0, NS = R0 ? 6 : 1, /* words round a column */ p = (x, y, e) => { if (R0) { const q = x / R0, s = Math.sin(q) * (R0 + e), d = Math.cos(q) * (R0 + e) - R0 + oL; return [a + U[0] * s + nx * d, cy + y, -(b + U[1] * s + ny * d)]; } const g = e + oL + (oR - oL) * clamp(x / sw + .5, -.2, 1.2), A = a + U[0] * x + nx * g, B = b + U[1] * x + ny * g; return [A, cy + y, -B]; };
    const cu = t.u + PAD + (t.r - t.l) / 2, cv = t.y + (t.d - t.a) / 2, rw = iw / 2 + 4, rh = ih / 2 + 4, bg = lin('#' + (o?.bg || base)), fl = clear(o?.fg ? lin(o.fg) : F[f], bg, sh > .45), kind = Q ? 3 : o?.t ? 2 : z === 'x' ? 1.2 : 1, up = o?.t ? .010 : .006, r = [];
    for (let q = 0; q < NS; q++) for (const [i0, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const i = R0 ? (2 * q + 1 + i0) / NS - 1 : i0, x = i * hw, y = j * hh, A = side ? p(-hw, y, .004) : p(x, -hh, .004), B = side ? p(hw, y, .004) : p(x, hh, .004); r.push(...p(x, y, up), i, j, (x - dx) / k / rw, -(y - dy) / k / rh, ...A, ...B, ...fl, ...bg, cu / AW, cv / AH, rw / AW, rh / AH, side ? 0 : 1, kind, 1 / (k * S), side ? Math.min(.2, m * .45 / hw) : .02); }
    O.push({ z, c: [a, cy, -b], n: [nx, 0, -ny], r: Math.hypot(hw, hh), h: Q ? Q[1] * .5 : sh, i: V.length / N, k: 6 * NS }); V.push(...r);
  }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); X.vbo(new Float32Array(V)); let at = 0; [3, 4, 3, 3, 3, 3, 4, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, N * 4, at * 4); at += n; }); gl.bindVertexArray(null); return { t, vao, O, w: AW, h: AH };
}
const N = 27;
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 t; layout(location=2) in vec3 a; layout(location=3) in vec3 b; layout(location=4) in vec3 f; layout(location=5) in vec3 g; layout(location=6) in vec4 r; layout(location=7) in vec4 k; uniform mat4 M; uniform vec3 sh; out vec3 w,wa,wb; out vec4 uv4; flat out vec3 fg,bg; flat out vec4 rc4,kk;
void main(){ w=p+sh; wa=a+sh; wb=b+sh; uv4=t; fg=f; bg=g; rc4=r; kk=k; gl_Position=M*vec4(w,1.); }`;
/** the fragment program is the one of the walls with another main part, so that signs get the same photographs and the same light */
const head = s => s.slice(0, s.indexOf('/*surf*/')).replace('in vec2 uv; in vec4 vc;', 'in vec3 wa,wb; in vec4 uv4; flat in vec3 fg,bg; flat in vec4 rc4,kk; uniform sampler2D LT; uniform vec2 ls;');
const main = (air, late) => `void main(){ vec3 n=face(w); float rc=length(w), q=kk.x<.5?uv4.x:uv4.y; vec3 c=bg*(.95+.07*uv4.y); if(kk.y<1.1) c=mix(photo(bg,wa,n),photo(bg,wb,n),clamp(q*.5+.5,0.,1.)); const vec3 Y=vec3(.299,.587,.114);
 float l0=dot(c,Y), lf=dot(fg,Y); vec3 k=kk.y>1.5?fg:fg*(lf>.59?clamp(.74+l0*.5,.80,1.):clamp(l0*1.38,.5,1.05)); 
 vec2 e=rc4.xy+uv4.zw*rc4.zw, T=e*ls, fx=dFdx(T), fy=dFdy(T); float px=max(length(fx),length(fy)), a=0.; if(max(abs(uv4.z),abs(uv4.w))<1.) a=texture(LT,e).r; a=clamp((a-.5)*max(1.,1.1/max(px,.02))+.5,0.,1.);
 ${air || 'c=mix(c,k,a);'}
 vec2 h=1.-abs(uv4.xy); float s=smoothstep(0.,kk.w,h.x)*smoothstep(0.,.20,h.y); if(kk.y>2.5){ h/=max(fwidth(uv4.xy),1e-5); s=clamp(min(h.x,h.y),0.,1.); } else if(kk.y>.5) s=a; o=fin(c); ${late} o=vec4(o.rgb*s,s); }`;
const AIRY = 'vec3 z=w+camW; if(dot(n,w)>0.) n=-n; float wt0,sn0; vec3 c0=c; aW_.z=-3.; c=air(c,z,n,rc,wt0,sn0); vec3 g1=k*clamp(c/max(c0,vec3(.02)),0.,2.2); if(lf<dot(bg,Y)){ c*=1.+.60*aM.x; g1=min(g1,c*.36); } else g1=mix(g1,max(g1,k*mix(.86,.70,aI.x)),aM.x); c=mix(c,g1,a);';      // after dark bright words shine and dark words stand before a washed wall
export const signs = {
  init(x) { X = x; },
  /** programs from those of the walls: FS by day, src(s) turns it into the one that knows the light of the hour */
  programs(FS, src) { this.day = () => P ||= X.prog(VS, head(FS) + main('', '')); let n = null; this.lit = () => n ||= X.prog(VS, src(head(FS) + main(AIRY, ''))); },
  async load() { D = await X.json('data/signs.json'); },
  need(L) { if (!D) return; const key = L.zones.includes('a') ? 'a' : 'G'; if (L.grid !== 'G' && L.grid !== 'm' && key !== 'a') return; let s = sets.get(key); if (!s) { sets.set(key, s = { ok: false }); build(key, key === 'a' ? ['a'] : ['x', 'h', 'w', 'e', 'v', 'r', 'm', 'k', 'u']).then(r => { if (r) Object.assign(s, r, { ok: true }); else setTimeout(() => sets.delete(key), 6000); }).catch(e => { console.warn('signs', e); }); } return s; },
  /** G: { L, cam, cy, ballIn, near, zones, pxa } ; set(p) prepares the uniforms the walls have too */
  draw(G, set) {
    const L = G.L, out = []; for (const s of [this.need(L)]) { if (!s?.ok) continue; const R = []; for (const o of s.O) { if (!L.zones.includes(o.z) || G.near(o.z) > 110 || !G.zones.get(o.z)?.ok) continue; const dx = o.c[0] - G.cam.a, dy = o.c[1] - G.cy, dz = o.c[2] + G.cam.b, d = Math.hypot(dx, dy, dz); if (dx * o.n[0] + dz * o.n[2] >= -.01 * d || o.h / d / G.pxa < 1.9 || !G.ballIn(dx, dy, dz, o.r)) continue; const q = R.at(-1); q && q[0] + q[1] === o.i ? q[1] += o.k : R.push([o.i, o.k]); } if (R.length) out.push([s, R]); }
    if (!out.length) return 0; const { gl } = X, u = set(G.lit ? this.lit() : this.day()); gl.uniform3f(u.sh, -G.cam.a, -G.cy, G.cam.b); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -6); let n = 0;
    for (const [s, R] of out) { X.bind(u.LT, s.t, 15); gl.uniform2f(u.ls, s.w, s.h); gl.bindVertexArray(s.vao); for (const [i, k] of R) { gl.drawArrays(gl.TRIANGLES, i, k); n += k / 6; } } gl.bindVertexArray(null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); return n;
  },
  get data() { return D; }, sets
};

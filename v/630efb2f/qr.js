// QR symbol of a short text, made in the page itself: bytes, error level M (15 % of the picture may be lost), versions 1 to 10 (up to 213 bytes).
// qr(text) gives { n, at(x, y) }: n modules a side, at() is true where the module is dark.
const EC = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];       // check bytes per block, then blocks and data bytes in each
const AL = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];                                                     // centres of the small squares
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + (x / 3 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];   // a module is turned over where this is 0

function check(data, k) { // the k check bytes of one block
  let g = [1]; for (let i = 0; i < k; i++) { const h = [...g, 0]; for (let j = 0; j < g.length; j++) if (g[j]) h[j + 1] ^= EXP[LOG[g[j]] + i]; g = h; }
  const r = [...data, ...Array(k).fill(0)]; for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let j = 1; j <= k; j++) if (g[j]) r[i + j] ^= EXP[LOG[g[j]] + LOG[c]]; } return r.slice(data.length);
}
function words(text) { // version and the row of bytes that goes into the picture
  const b = new TextEncoder().encode(text), v = EC.findIndex(([, ...q], i) => { let n = 0; for (let j = 0; j < q.length; j += 2) n += q[j] * q[j + 1]; return b.length + (i > 8 ? 3 : 2) <= n; }); if (v < 0) throw Error('too long for a QR symbol');
  const [k, ...q] = EC[v], bits = []; const put = (x, n) => { while (n--) bits.push(x >> n & 1); }; let size = 0; for (let j = 0; j < q.length; j += 2) size += q[j] * q[j + 1];
  put(4, 4); put(b.length, v > 8 ? 16 : 8); for (const x of b) put(x, 8); put(0, Math.min(4, size * 8 - bits.length)); while (bits.length % 8) bits.push(0); const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; D.length < size; i++) D.push(i % 2 ? 17 : 236);
  const B = []; let at = 0; for (let j = 0; j < q.length; j += 2) for (let i = 0; i < q[j]; i++) { B.push(D.slice(at, at + q[j + 1])); at += q[j + 1]; } const C = B.map(d => check(d, k)), out = []; for (let i = 0; i < B[B.length - 1].length; i++) for (const d of B) if (i < d.length) out.push(d[i]); for (let i = 0; i < k; i++) for (const c of C) out.push(c[i]); return [v, out];
}
const bch = (x, g, n) => { let r = x << n; const top = n; for (let i = 31 - Math.clz32(r); r && i >= top; i = 31 - Math.clz32(r)) r ^= g << i - top; return x << n | r; };       // check bits of the format (10 of them) and of the version (12)
function penalty(m, n) { // how hard the picture is to read
  let p = 0, dark = 0; const run = get => { for (let y = 0; y < n; y++) { let c = 1, w = 0; for (let x = 0; x < n; x++) { const v = get(x, y); if (x && v === get(x - 1, y)) { c++; if (c === 5) p += 3; else if (c > 5) p++; } else c = 1; w = (w << 1 | v) & 2047; if (x > 9 && (w === 0b10111010000 || w === 0b00001011101)) p += 40; } } };
  run((x, y) => m[y * n + x]); run((x, y) => m[x * n + y]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = m[y * n + x]; dark += v; if (x && y && v === m[y * n + x - 1] && v === m[y * n - n + x] && v === m[y * n - n + x - 1]) p += 3; } return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
export function qr(text) {
  const [v, W] = words(text), n = 21 + v * 4, m = new Uint8Array(n * n), fix = new Uint8Array(n * n), set = (x, y, d) => { if (x < 0 || y < 0 || x >= n || y >= n) return; m[y * n + x] = d ? 1 : 0; fix[y * n + x] = 1; };
  for (const [X, Y] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(X + x, Y + y, r !== 2 && r !== 4); }
  for (const Y of AL[v]) for (const X of AL[v]) if (!fix[Y * n + X]) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(X + x, Y + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); for (let i = 8; i < n - 8; i++) { if (!fix[6 * n + i]) set(i, 6, i % 2 === 0); if (!fix[i * n + 6]) set(6, i, i % 2 === 0); }
  const form = k => { const f = bch(k, 0x537, 10) ^ 0x5412, b = i => f >> i & 1; for (let i = 0; i < 6; i++) { set(8, i, b(i)); set(14 - i - 9 + 0, 8, b(i + 9)); } set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, 1); }; form(0);
  if (v > 5) { const f = bch(v + 1, 0x1f25, 12); for (let i = 0; i < 18; i++) { const a = i / 3 | 0, b = n - 11 + i % 3; set(a, b, f >> i & 1); set(b, a, f >> i & 1); } }
  let i = 0; for (let x = n - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let k = 0; k < n; k++) { const y = up ? n - 1 - k : k; for (const X of [x, x - 1]) if (!fix[y * n + X]) { m[y * n + X] = i < W.length * 8 ? W[i >> 3] >> 7 - i % 8 & 1 : 0; i++; } } }
  let best = null; for (let k = 0; k < 8; k++) { form(k); const c = m.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fix[y * n + x] && !MASK[k](x, y)) c[y * n + x] ^= 1; const p = penalty(c, n); if (!best || p < best.p) best = { p, c }; } const M = best.c; return { n, at: (x, y) => x >= 0 && y >= 0 && x < n && y < n && M[y * n + x] === 1 };
}

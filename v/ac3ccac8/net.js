// The public copy of the page: people meet here without an account and without a server of our own.
// Everybody in a room listens to one line on free public message brokers (MQTT over WebSocket) and, for networks that let only ordinary web traffic through,
// on open relays of the Nostr network. What travels there is encrypted with a key made from the name of the room and signed by the sender.
// In rooms with a private name the devices then connect to each other directly and stop using the brokers.
// Nothing is stored on the way. The page sees the same small interface as inside Claude: use('room'), use('downloads').
(() => {
  'use strict';
  // a web host lets browsers keep files for some minutes: every file is asked for with a mark of its content, so that old and new parts never mix
  const VER = {"data/air.json":"5fbb486","data/learn.json":"e6f942b","data/quest.json":"90a5e42","data/signs.json":"4a91882","data/srv.json":"b308309","data/type.json":"ff0e9dd","data/world.json":"38a300c","k/air.png":"91ca3c8","k/car.webp":"72c5ef7","k/chaiyo.png":"79dc3f7","k/hair.png":"ab45841","k/host.png":"06710c2","k/l0.png":"f1e857a","k/la.png":"69e5730","k/lb.png":"4c1208f","k/ld.png":"a9e78f8","k/lf.png":"87aebfd","k/lg.png":"6257f74","k/lm.png":"5559a8f","k/lo.png":"7e005a1","k/ls.png":"a6c932c","k/m0.webp":"9c97780","k/m1.webp":"409397d","k/m2.webp":"91a5521","k/man.png":"962f673","k/mon0.png":"5152803","k/mon1.png":"761889d","k/n00.jpg":"5f75610","k/n01.jpg":"3f200f6","k/n02.jpg":"70c1e4c","k/n03.jpg":"3d493d7","k/n04.jpg":"b8fd31a","k/n05.jpg":"3b7c6a3","k/n06.jpg":"ae4eb3b","k/n07.jpg":"27e99a8","k/n08.jpg":"e070586","k/n09.jpg":"3bf2e90","k/n10.jpg":"7028caf","k/n11.jpg":"12a700f","k/n12.jpg":"f6025f6","k/n13.jpg":"6ed911b","k/n14.jpg":"3f708e8","k/n15.jpg":"35783c3","k/n16.jpg":"936d6d8","k/n17.jpg":"e34f7b9","k/n18.jpg":"d6993b4","k/n19.jpg":"e5cd67b","k/n20.jpg":"ea39f00","k/n21.jpg":"d1bedc4","k/n22.jpg":"f8ab6f8","k/n23.jpg":"2ec78b2","k/n24.jpg":"8e3ae31","k/n25.jpg":"df933bf","k/n26.jpg":"58341b8","k/n27.jpg":"6a59a30","k/n28.jpg":"e773143","k/n29.jpg":"88de64d","k/n30.jpg":"4c71117","k/n31.jpg":"529d8dd","k/n32.jpg":"73d6ae4","k/n33.jpg":"d428d44","k/n34.jpg":"8c373b9","k/n35.jpg":"9bf9f70","k/n36.jpg":"2f5b0aa","k/n37.jpg":"5973635","k/n38.jpg":"a900318","k/n39.jpg":"d28ef2c","k/n40.jpg":"8ce25b4","k/n41.jpg":"e3e4d37","k/n42.jpg":"55172e9","k/n43.jpg":"ca7397b","k/n44.jpg":"773e16c","k/n45.jpg":"eb393db","k/n46.jpg":"eab773a","k/n47.jpg":"4977ed3","k/n48.jpg":"83aeb61","k/n49.jpg":"d2214a1","k/n50.jpg":"30323fe","k/n51.jpg":"f7d8fcd","k/n52.jpg":"bcaae07","k/n53.jpg":"6522e34","k/n54.jpg":"3c81862","k/n55.jpg":"7e39f84","k/n56.jpg":"d0526a1","k/n57.jpg":"b7d9207","k/n58.jpg":"789f94d","k/n59.jpg":"a38a097","k/n60.jpg":"db0c0fc","k/n61.jpg":"2f01d6c","k/n62.jpg":"3169c85","k/n63.jpg":"00752ef","k/n64.jpg":"9afa221","k/n65.jpg":"b254620","k/n66.jpg":"c6d8a2e","k/n67.jpg":"bc4a057","k/n68.jpg":"0af9262","k/n69.jpg":"dd0cb14","k/n70.jpg":"e28e443","k/near.png":"80bc01c","k/nets.png":"789ad3f","k/play.png":"52a030a","k/props.png":"f296ee0","k/t.png":"3d6c6b1","k/za.jpg":"d69d34a","k/zb.jpg":"257b414","k/zc.jpg":"e4f1be4","k/zd.jpg":"c78a059","k/ze.jpg":"d2560db","k/zf.jpg":"099bde0","k/zg.jpg":"3626a95","k/zh.jpg":"c91d5ac","k/zk.jpg":"413afa0","k/zm.jpg":"c9d198a","k/zo.jpg":"b090e0a","k/zr.jpg":"d1e16c6","k/zs.jpg":"57945bf","k/zu.jpg":"7c0b7df","k/zv.jpg":"eb891e3","k/zw.jpg":"c20b757","k/zx.jpg":"41410cb","p/L10.jpg":"aff9ef1","p/L12.jpg":"17a5a7b","p/L13.jpg":"2351053","p/L14.jpg":"4f1e2cb","p/L15.jpg":"2b56b01","p/L16.jpg":"270edc7","p/L18.jpg":"f38e896","p/L19.jpg":"6603d38","p/L20.jpg":"c930d07","p/L21.jpg":"e37c8d8","p/L22.jpg":"3977b97","p/L23.jpg":"53424d4","p/L24.jpg":"22bccbb","p/L25.jpg":"5cd47a5","p/L27.jpg":"e9013b2","p/L28.jpg":"6f05e08","p/L29.jpg":"a56cb2f","p/L30.jpg":"57ae6b0","p/L31.jpg":"c98f7f7","p/L32.jpg":"3741ba2","p/L33.jpg":"8b78bbe","p/L34.jpg":"54e9ffe","p/L35.jpg":"fc11fdb","p/L36.jpg":"bb5248e","p/L37.jpg":"1e74b0c","p/L38.jpg":"8299df3","p/L39.jpg":"7a25962","p/L41.jpg":"9b6c31e","p/L42.jpg":"795ed82","p/t00_t.jpg":"c3d3f79","p/t010_t.jpg":"22e4439","p/t011_t.jpg":"09b3de5","p/t01_t.jpg":"85306d8","p/t02_t.jpg":"0329e92","p/t03_t.jpg":"95ef29e","p/t04_t.jpg":"4627a8e","p/t05_t.jpg":"62084c7","p/t06_t.jpg":"5979346","p/t07_t.jpg":"fa76b09","p/t08_t.jpg":"3e43f71","p/t09_t.jpg":"758f2cc","p/t10_t.jpg":"bca2191","p/t11_t.jpg":"89a1427","p/t12_t.jpg":"5201e21","p/t13_t.jpg":"5275bde","p/t14_t.jpg":"69cec08","p/t15_t.jpg":"6808b7d","p/t16_t.jpg":"013328e","p/t17_t.jpg":"2a8884d","p/t20_t.jpg":"4c59cad","p/t21_t.jpg":"73d5fe3","p/t22_t.jpg":"bbfa5d6","p/t23_t.jpg":"faed95b","p/t24_t.jpg":"4d12914","p/t25_t.jpg":"177fd1b","p/t26_t.jpg":"536bf1e","p/t27_t.jpg":"32e658e","p/t28_t.jpg":"446c417","p/t29_t.jpg":"e944d00","p/t30_t.jpg":"d35d3b2","p/t31_t.jpg":"0db645e","p/t32_t.jpg":"821ce08","p/t33_t.jpg":"3113f08","p/t34_t.jpg":"bfc131d","p/t35_t.jpg":"1499630"}, get = window.fetch, HERE = document.currentScript.src; window.fetch = (u, o) => get.call(window, typeof u === 'string' && VER[u] ? u + '?v=' + VER[u] : u, o);
  const OPEN = 'ห้องรวม', SITE = location.origin + location.pathname.replace(/index\.html$/, ''), ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/'], RELAYS = ['wss://nos.lol/', 'wss://relay.primal.net/', 'wss://nostr.mom/', 'wss://relay.snort.social/'], FAST = 7, SLOW = 120, KIND = 25117;
  const MAXP = 24, DIRECT = 12, GONE = 22000, te = new TextEncoder(), td = new TextDecoder(), now = () => performance.now(), later = (f, t) => setTimeout(f, t), wait = t => new Promise(r => setTimeout(r, t)), rnd = n => crypto.getRandomValues(new Uint8Array(n)), hex = u => [...u].map(v => v.toString(16).padStart(2, '0')).join(''), b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), sub = crypto.subtle, fail = (code, m) => Object.assign(Error(m || code), { code }), norm = c => String(c || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 24), glue = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const log = { in: 0, out: 0, bad: 0, direct: 0 }, DBG = location.search.includes('dbg') || !!document.documentElement.dataset.check;

  /* ---------- the lines ---------- */
  const L = [], CON = new Set(); let live = false, waiting = []; const mask = () => L.reduce((m, l) => m | (l.up ? 1 << l.i : 0), 0), up1 = async t => { if (live) return true; await Promise.race([new Promise(r => waiting.push(r)), wait(t)]); return live; };
  function lines() { const u = L.some(l => l.up); if (u !== live) { live = u; if (u) { waiting.forEach(f => f()); waiting = []; } for (const f of CON) try { f(u); } catch { } } if (u && R) R.hello(0); }
  const heard = (topic, body, i) => { if (body.length < 24000) for (const r of BUS.values()) if (r.id && topic.startsWith(r.id)) r.hear(body, i, topic.endsWith('/u')); };

  /* the few packets of MQTT 3.1.1 that are needed */
  const text = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (h, head, body) => { const n = head.length + (body ? body.length : 0), l = []; let x = n; do { const d = x % 128; x = Math.floor(x / 128); l.push(x ? d | 128 : d); } while (x); const o = new Uint8Array(1 + l.length + n); o[0] = h; o.set(l, 1); o.set(head, 1 + l.length); if (body) o.set(body, 1 + l.length + head.length); return o; };
  class Line {
    constructor(url, i) { this.url = url; this.i = i; this.up = false; this.tries = 0; this.T = new Set(); this.pid = 1; this.open(); }
    open() {
      let w; try { w = new WebSocket(this.url, 'mqtt'); } catch { return; } this.w = w; w.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); const late = later(() => w.close(), 10000);
      w.onopen = () => { try { w.send(packet(0x10, [...text('MQTT'), 4, 2, 0, 45, ...text('tw' + hex(rnd(9)))])); } catch { } }; w.onmessage = e => { this.last = now(); if (typeof e.data !== 'string') this.take(new Uint8Array(e.data)); };
      this.ready = () => { clearTimeout(late); if (this.up) return; this.up = true; this.tries = 0; for (const t of this.T) this.ask(t); this.beat = setInterval(() => { if (now() - this.last > 60000) w.close(); else this.put(Uint8Array.of(0xC0, 0)); }, 20000); lines(); };
      w.onclose = () => { clearTimeout(late); clearInterval(this.beat); if (this.w !== w) return; const was = this.up; this.up = false; if (was) lines(); later(() => this.open(), Math.min(30000, 1000 * 1.8 ** this.tries++) * (.7 + Math.random() * .6)); };
    }
    put(u) { if (this.w?.readyState === 1 && this.w.bufferedAmount < 400000) try { this.w.send(u); return true; } catch { } return false; }
    ask(t) { this.pid = this.pid % 65000 + 1; this.put(packet(0x82, [this.pid >> 8, this.pid & 255, ...text(t), 0])); }
    listen(t) { if (this.T.has(t)) return; this.T.add(t); if (this.up) this.ask(t); }
    deaf(t) { if (!this.T.delete(t) || !this.up) return; this.pid = this.pid % 65000 + 1; this.put(packet(0xA2, [this.pid >> 8, this.pid & 255, ...text(t)])); }
    say(t, body) { return this.up && this.put(packet(0x30, text(t), body)); }
    take(u) { const b = this.buf.length ? glue(this.buf, u) : u; let p = 0; while (b.length - p >= 2) { let n = 0, m = 1, k = p + 1, d = 128; while (d & 128 && k < b.length && m < 3e8) { d = b[k++]; n += (d & 127) * m; m *= 128; } if (d & 128 || b.length < k + n) break; this.got(b[p], b.subarray(k, k + n)); p = k + n; } this.buf = b.slice(p); if (this.buf.length > 200000) this.w.close(); }
    got(h, b) { const t = h >> 4; if (t === 2) { if (b[1] === 0) this.ready(); else this.w.close(); } else if (t === 3 && b.length > 2) { const n = b[0] << 8 | b[1]; heard(td.decode(b.subarray(2, 2 + n)), b.slice(2 + n + (h >> 1 & 3 ? 2 : 0)), this.i); } }
  }

  /* open relays of the Nostr network: short-lived notes that are passed on and not kept, signed with a key made for this visit */
  let NK = null, noted = null; const tag = t => t.slice(4, 36) + t.slice(-1), untag = t => 'tw1/' + t.slice(0, 32) + '/' + t.slice(-1);
  const notes = () => noted ||= new Promise(r => { const s = document.createElement('script'); s.src = new URL('note.js', HERE).href; s.onload = () => { NK = window.noteKey(); RELAYS.forEach((u, i) => { const l = new Note(u, 3 + i); for (const b of BUS.values()) if (b.id) b.join(l); L.push(l); }); r(true); }; s.onerror = () => { noted = null; r(false); }; document.head.append(s); });
  const note = async (t, body) => { const e = { pubkey: NK.pub, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['t', tag(t)]], content: b64(body) }, h = new Uint8Array(await sub.digest('SHA-256', te.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])))); e.id = hex(h); e.sig = await NK.sign(h); return JSON.stringify(['EVENT', e]); };
  class Note {
    constructor(url, i) { this.url = url; this.i = i; this.up = false; this.tries = 0; this.no = 0; this.T = new Set(); this.open(); }
    open() {
      let w; try { w = new WebSocket(this.url); } catch { return; } this.w = w; const late = later(() => w.close(), 12000);
      w.onopen = () => { clearTimeout(late); this.up = true; this.no = 0; for (const t of this.T) this.ask(t); lines(); };
      w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m[0] === 'EVENT' && m[2]?.kind === KIND && m[2].pubkey !== NK.pub && typeof m[2].content === 'string' && m[2].content.length < 32000) { const t = m[2].tags?.find?.(q => q[0] === 't')?.[1]; if (/^[0-9a-f]{32}[hu]$/.test(t || '')) try { heard(untag(t), unb64(m[2].content), this.i); } catch { } } else if (m[0] === 'OK') { if (m[2]) { this.no = 0; this.tries = 0; } else if (++this.no > 2) { this.tries = Math.max(this.tries, 7); w.close(); } } };
      w.onclose = () => { clearTimeout(late); if (this.w !== w) return; const was = this.up; this.up = false; if (was) lines(); later(() => this.open(), Math.min(60000, 1200 * 1.8 ** this.tries++) * (.7 + Math.random() * .6)); };
    }
    put(s) { if (this.w?.readyState === 1 && this.w.bufferedAmount < 200000) try { this.w.send(s); return true; } catch { } return false; }
    ask(t) { this.put(JSON.stringify(['REQ', tag(t).slice(-20), { kinds: [KIND], '#t': [tag(t)] }])); }
    listen(t) { if (this.T.has(t)) return; this.T.add(t); if (this.up) this.ask(t); }
    deaf(t) { if (this.T.delete(t) && this.up) this.put(JSON.stringify(['CLOSE', tag(t).slice(-20)])); }
  }

  /* ---------- who one is: a key made for this visit, its short print is the name on the line ---------- */
  let K = null, pub = null, id = '', seq = 0, turn = 0; const print = async p => hex(new Uint8Array(await sub.digest('SHA-256', p)).subarray(0, 10)), SIG = { name: 'ECDSA', hash: 'SHA-256' }, EC = { name: 'ECDSA', namedCurve: 'P-256' };
  const born = (async () => { K = await sub.generateKey(EC, false, ['sign', 'verify']); pub = new Uint8Array(await sub.exportKey('raw', K.publicKey)); id = await print(pub); own(); })();

  /* ---------- the people ---------- */
  const H = new Set(), dirty = { joined: new Set(), left: new Map(), updated: new Set() }, ALL = new Map(); let me = {}, snap = Object.freeze([]), queued = false; // ALL: id -> what the page sees
  const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
  function show(k, presence, mine) { const had = ALL.has(k); ALL.set(k, Object.freeze({ peer: k, by: null, isMe: !!mine, sameTab: !!mine, kind: 'viewer', guest: false, presence: freeze(presence), updatedAt: Date.now() })); if (!had) { dirty.joined.add(k); dirty.left.delete(k); } else if (!dirty.joined.has(k)) dirty.updated.add(k); tell(); }
  function hide(k) { const o = ALL.get(k); if (!o) return; ALL.delete(k); if (dirty.joined.has(k)) dirty.joined.delete(k); else dirty.left.set(k, o); dirty.updated.delete(k); tell(); }
  function tell() { if (queued) return; queued = true; later(spread, 16); }
  function spread() { queued = false; snap = Object.freeze([...ALL.values()]); const g = s => [...s].map(k => ALL.get(k)).filter(Boolean), c = { peers: snap, joined: g(dirty.joined), left: [...dirty.left.values()], updated: g(dirty.updated) }; dirty.joined.clear(); dirty.left.clear(); dirty.updated.clear(); for (const h of [...H]) try { if (!h.first) { h.first = true; h.f({ peers: snap, joined: [...snap], left: [], updated: [] }); } else if (c.joined.length + c.left.length + c.updated.length) h.f(c); } catch (e) { console.warn('room', e); } }
  const own = () => { if (id) show(id, { ...me }, true); };

  /* ---------- a room ---------- */
  const BUS = new Map(), STR = new Map(); let R = null, watched = ''; // BUS: rooms one listens to; R: the one one is in; STR: keys of people met on this visit
  const KEYS = new Set('s l n k j p c e g x i t h z f w q d o u'.split(' ')), okay = p => { if (!p || typeof p !== 'object' || Array.isArray(p)) return null; const o = {}; let n = 0; for (const k in p) if (KEYS.has(k)) { o[k] = p[k]; n += JSON.stringify(p[k] ?? null).length; } return n < 6000 ? o : null; }, piece = b => Array.isArray(b) && b.length === 4 && JSON.stringify(b).length < 1300 ? b : null, low = m => m & -m, at = b => L.find(l => 1 << l.i === b);
  class Bus {
    constructor(code) { this.code = code; this.P = new Map(); this.had = new Map(); this.Q = Promise.resolve(); this.id = ''; this.key = null; this.n = 0; this.open = code === norm(OPEN); this.made = this.make(); BUS.set(code, this); }
    async make() { await born; const k = await sub.importKey('raw', te.encode(this.code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('twin-walk/1'), iterations: 150000 }, k, 384)); this.key = await sub.importKey('raw', b.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); if (BUS.get(this.code) !== this) return; this.id = 'tw1/' + hex(b.subarray(32)); this.tune(); }
    join(l) { l.listen(this.id + '/h'); this === R ? l.listen(this.id + '/u') : l.deaf(this.id + '/u'); }      // places and words only for those who are in the room
    tune() { if (this.id) for (const l of L) this.join(l); }
    async seal(m) { m.f = id; m.n = ++seq; const j = te.encode(JSON.stringify(m)), s = new Uint8Array(await sub.sign(SIG, K.privateKey, glue(te.encode(this.id), j))), iv = rnd(12); return glue(iv, new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, this.key, glue(s, j)))); }
    // to: the lines to use (bits). Default all that are up.
    async send(m, to = 127, inside = m.k === 'u') { if (!this.key) return; to &= mask(); if (!to) return; const u = await this.seal(m), t = this.id + (inside ? '/u' : '/h'); for (const l of L) if (to & 1 << l.i && l.i < 3 && l.say(t, u)) log.out++; if (to & SLOW) { const e = await note(t, u); for (const l of L) if (to & 1 << l.i && l.i > 2 && l.put(e)) log.out++; } }
    // the lines for those without a direct one. Every parcel goes over two brokers at once, over all of them until the other side has told on which ones it hears us; the relays take turns and serve those whom no broker reaches
    reach(fast) { let to = 0; for (const p of this.P.values()) if (!p.d) { const c = mask() & p.m, F = c & FAST, g = F & (p.w ?? 0), g1 = low(g), deaf = !g && now() - p.born > 12000 && (p.w !== undefined || !(this.ears(p) & FAST)); if (fast) to |= g ? g1 | low(g & ~g1) : F; else if (!F || deaf) { const s = [3, 4, 5, 6].filter(i => c & 1 << i); if (s.length) to |= 1 << s[turn % s.length]; } } return to; }
    ears(p) { let m = 0; p.on.forEach((t, i) => { if (now() - t < 17000) m |= 1 << i; }); return m; }      // the lines on which this person was heard lately
    hear(u, i, inside) { // the same parcel comes over several lines: it is opened once
      const q = String.fromCharCode(...u.subarray(0, 12)); let e = this.had.get(q); if (e) { if (inside) { e.l |= 1 << i; if (e.p) e.p.on[i] = now(); } return; } e = { l: inside ? 1 << i : 0, p: null }; this.had.set(q, e); if (this.had.size > 800) this.had.delete(this.had.keys().next().value);
      if (this.n > 400) return; this.n++; this.Q = this.Q.then(() => this.read(u, e)).catch(() => { log.bad++; }).finally(() => { this.n--; });
    }
    async read(u, e) {
      const c = new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, this.key, u.subarray(12))), j = c.subarray(64), m = JSON.parse(td.decode(j)); if (m.f === id || typeof m.f !== 'string' || !/^[0-9a-f]{20}$/.test(m.f)) return; const p = this.P.get(m.f); let key = p?.key || STR.get(m.f);
      if (!key) { if (typeof m.q !== 'string') { this.poke(); return; } const q = unb64(m.q); if (q.length !== 65 || await print(q) !== m.f) return; key = await sub.importKey('raw', q, EC, false, ['verify']); STR.set(m.f, key); if (STR.size > 300) STR.delete(STR.keys().next().value); }
      if (!await sub.verify(SIG, key, c.subarray(0, 64), glue(te.encode(this.id), j))) throw Error('sign'); log.in++; this.act(m, key, false); const o = this.P.get(m.f); if (o) { e.p = o; for (let i = 0; i < 7; i++) if (e.l & 1 << i) o.on[i] = now(); }
    }
    poke() { if (this.pt) return; this.pt = later(() => { this.pt = 0; this.asked = now(); this.send({ k: 'q', q: b64(pub) }); }, 200 + Math.random() * 400); }      // somebody unknown speaks, or one looks in from outside: ask everybody to say who they are
    act(m, key, d) {
      let p = this.P.get(m.f); if (m.k === 'q') { if (this === R && !(this.qs?.f === m.f && this.qs.n === m.n)) { this.qs = m; this.hello(60 + Math.random() * 300); } return; }
      if (m.k === 'b') { if (p) this.drop(p); return; }
      if (m.k === 'h') { const q = okay(m.p); if (!q) return; q.s = this.code; const fresh = !p; if (fresh) { if (this.P.size >= MAXP + 6) return; p = { id: m.f, key, st: {}, kn: {}, on: Array(7).fill(-1e9), m: 127, fail: 0, sig: new Set(), born: now() }; this.P.set(m.f, p); if (this === R && !m.r) this.hello(40 + Math.random() * 200); } p.seen = now(); if (Number.isInteger(m.m)) p.m = m.m & 127; const w = m.w?.[id.slice(0, 8)]; if (Number.isInteger(w)) p.w = w & 127; if (this.merge(p, m.n, q, true) || fresh) show(p.id, { ...p.st }); if (this === R) this.call(p); return; }
      if (!p) { this.poke(); return; } p.seen = now(); if (m.k === 'u') { const q = okay(m.u || {}); if (q && this.merge(p, m.n, q, false)) show(p.id, { ...p.st }); if (Array.isArray(m.b)) for (const b of m.b.slice(0, 40)) if (piece(b)) { if (dirty.updated.has(p.id) || dirty.joined.has(p.id)) spread(); show(p.id, { ...p.st, b }); } return; }
      if ((m.k === 's' || m.k === 'c') && m.to === id && this === R && !p.sig.has(m.n)) { p.sig.add(m.n); this.signal(p, m).catch(() => { }); }
    }
    merge(p, n, q, whole) { // whatever way and in whatever order the parcels come: the newest value of every key wins
      let any = false; const N = p.kn, st = p.st; for (const k in q) { if ((k === 's' && !whole) || (N[k] || 0) >= n) continue; N[k] = n; if (q[k] === null) { if (k in st) { delete st[k]; any = true; } } else if (!whole || JSON.stringify(q[k]) !== JSON.stringify(st[k])) { st[k] = q[k]; any = true; } } if (whole) for (const k in st) if (!(k in q) && (N[k] || 0) < n) { delete st[k]; N[k] = n; any = true; } return any;
    }
    card(r) { const w = {}; if (this === R) for (const p of this.P.values()) if (!p.d) w[p.id.slice(0, 8)] = this.ears(p); return { k: 'h', q: b64(pub), m: mask(), p: { ...me, s: this.code }, r, w }; }      // who one is and everything one shows
    hello(t) { if (this.ht) return; this.ht = later(() => { this.ht = 0; if (this !== R) return; this.at = now(); this.send(this.card()); }, t); }
    drop(p) { if (this.P.get(p.id) !== p) return; this.P.delete(p.id); this.cut(p); hide(p.id); }
    cut(p) { p.d = false; const c = p.pc; p.pc = p.dc = null; if (c) try { c.close(); } catch { } }
    leave() { for (const p of this.P.values()) this.cut(p); }
    close() { BUS.delete(this.code); for (const p of [...this.P.values()]) this.drop(p); if (this.id) for (const l of L) { l.deaf(this.id + '/h'); l.deaf(this.id + '/u'); } }

    /* direct lines between devices, only in rooms with a private name; the one with the smaller print calls */
    call(p) { if (this.open || p.pc || p.d || id > p.id || p.fail > 3 || now() < (p.again || 0) || !window.RTCPeerConnection || [...this.P.values()].filter(q => q.pc).length >= DIRECT) return; const c = this.wire(p); (async () => { await c.setLocalDescription(await c.createOffer()); await this.gather(c); if (p.pc !== c) return; await this.send(this.card(1)); if (p.pc === c) this.send({ k: 's', to: p.id, d: { type: c.localDescription.type, sdp: c.localDescription.sdp } }); })().catch(() => this.cut(p)); }
    gather(c) { return Promise.race([wait(1300), new Promise(r => { if (c.iceGatheringState === 'complete') r(); c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') r(); }); })]).then(() => { c.told = true; }); }
    wire(p) {
      this.cut(p); const c = p.pc = new RTCPeerConnection({ iceServers: ICE }), d = p.dc = c.createDataChannel('w', { negotiated: true, id: 1 }), bad = () => { if (p.pc !== c) return; const was = p.d; this.cut(p); p.fail++; p.again = now() + 9000 * p.fail; if (was) { p.seen = Math.min(p.seen, now() - GONE + 8000); this.hello(0); } }; c.onicecandidate = e => { if (e.candidate && c.told && p.pc === c) this.send({ k: 'c', to: p.id, c: e.candidate.toJSON() }); }; c.onconnectionstatechange = () => { if (c.connectionState === 'failed' || c.connectionState === 'closed') bad(); else if (c.connectionState === 'disconnected') later(() => { if (c.connectionState === 'disconnected') bad(); }, 4000); }; p.bad = bad; later(() => { if (p.pc === c && !p.d) bad(); }, 16000);
      d.onopen = () => { if (p.pc !== c) return; p.d = true; p.fail = 0; log.direct++; p.seen = p.ds = now(); this.tell(p, this.card(1)); }; d.onclose = bad; d.onmessage = e => { if (p.pc !== c || typeof e.data !== 'string' || e.data.length > 90000) return; p.ds = now(); try { const m = JSON.parse(e.data); m.f = p.id; if ('hubab'.includes(m.k)) { log.in++; if (m.k === 'a') p.seen = now(); else this.act(m, p.key, true); } } catch { log.bad++; } }; return c;
    }
    async signal(p, m) { if (this.open) return; if (m.k === 'c') { await p.pc?.addIceCandidate(m.c).catch(() => { }); return; } const d = m.d; if (!d || typeof d.sdp !== 'string' || d.sdp.length > 9000) return; if (d.type === 'offer') { if (id < p.id) return; const c = this.wire(p); await c.setRemoteDescription(d); await c.setLocalDescription(await c.createAnswer()); await this.gather(c); if (p.pc === c) this.send({ k: 's', to: p.id, d: { type: c.localDescription.type, sdp: c.localDescription.sdp } }); } else if (d.type === 'answer' && p.pc && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription(d); }
    tell(p, m) { if (!p.d || p.dc?.readyState !== 'open' || p.dc.bufferedAmount > 800000) return; m.n = ++seq; try { p.dc.send(JSON.stringify(m)); log.out++; } catch { } }
  }

  /* ---------- the own words and steps go out in small parcels: over the direct lines, over the brokers, over the relays ---------- */
  const ways = [{ u: {}, b: [], t: 0 }, { u: {}, b: [], t: 0 }, { u: {}, b: [], t: 0 }]; let beat = 0, tick0 = now(); const clear = () => { for (const w of ways) { w.u = {}; w.b = []; } }, load = (w, n) => { const m = { k: 'u', u: w.u }; w.u = {}; if (w.b.length) m.b = w.b.splice(0, n); return m; };
  function pulse() {
    const t = now(), gap = t - tick0; tick0 = t; if (gap > 4000) for (const b of BUS.values()) for (const p of b.P.values()) { p.seen += gap; p.ds += gap; p.on = p.on.map(x => x + gap); }      // the page was asleep, not the others
    if (R) {
      for (const p of R.P.values()) if (p.d && t - p.ds > 14000) p.bad();      // a direct line on which nothing comes any more
      const all = [...R.P.values()], near = all.filter(p => p.d), f = R.reach(true), s = R.reach(false), has = w => w.b.length || Object.keys(w.u).length, [A, B, C] = ways;
      if (t > A.t && has(A)) { A.t = t + 60; const m = load(A, 12); for (const p of near) R.tell(p, { ...m }); if (!near.length) A.b = []; }
      if (t > B.t && has(B)) { B.t = t + 140 + 12 * all.length; const m = load(B, 3); if (f) R.send(m, f); else B.b = []; }
      if (t > C.t && has(C)) { const n = Math.max(1, Math.min(4, L.filter(l => l.i > 2 && l.up).length)); C.t = t + 1200 / n + 40 * all.length; const m = load(C, 8); if (s) { turn++; R.send(m, s); } else C.b = []; }      // each relay is asked for less than one note a second
      if (t > beat) { beat = t + 4500 + Math.random() * 1500; for (const p of near) R.tell(p, { k: 'a' }); let to = s; for (const p of all) if (!p.d) to |= mask() & p.m & FAST; if (to) { turn++; R.send(R.card(1), to, true); } if (t - (R.sent0 || 0) > 14000) { R.sent0 = t; R.send(R.card(1), FAST | s); } }
    }
    if (!(mask() & FAST)) for (const b of BUS.values()) if (b !== R && b.id && live && t > (b.asked || 0) + 24000) { b.asked = t; b.poke(); }
    for (const b of BUS.values()) for (const p of [...b.P.values()]) if (t - p.seen > GONE + (b === R ? 0 : 9000)) b.drop(p);
  }
  setInterval(pulse, 33);
  const need = async code => { const c = norm(code), b = BUS.get(c) || new Bus(c); await b.made; return b; };
  function tidy() { for (const b of [...BUS.values()]) if (b !== R && b.code !== watched && (R || !b.open)) b.close(); if (!R && !BUS.has(norm(OPEN))) need(OPEN).then(b => { if (BUS.get(b.code) === b) b.poke(); }).catch(() => { }); }
  async function presence(patch) {
    if (!patch || typeof patch !== 'object') throw fail('invalid_argument'); await born; const b = patch.b, q = okay(patch); if (!q) throw fail('invalid_argument', 'too large');
    if ('s' in q) { const c = norm(q.s); if (!c) { const r = R; if (r) { for (const p of r.P.values()) r.tell(p, { k: 'b' }); r.send({ k: 'b', q: b64(pub) }); r.leave(); R = null; r.tune(); } me = {}; clear(); own(); tidy(); return; }
      if (!R || R.code !== c) { if (R) await presence({ s: null }); if (c !== norm(OPEN)) notes(); if (!await up1(12000)) throw fail('unavailable'); const r = await need(c); if (r.P.size >= MAXP) throw fail('limit_reached'); R = r; r.at = 0; r.tune(); for (const p of r.P.values()) { p.fail = 0; p.again = 0; } tidy(); } }
    for (const k in q) { if (q[k] === null) delete me[k]; else if (q[k] !== undefined) me[k] = JSON.parse(JSON.stringify(q[k])); if (R && k !== 's') for (const w of ways) w.u[k] = q[k] === undefined ? null : q[k]; } own(); if ('s' in q && R) { R.hello(0); beat = now() + 2500; for (const p of R.P.values()) R.call(p); }
    if (b && piece(b) && R) { const P = [...R.P.values()], on = [P.some(p => p.d), !!R.reach(true), !!R.reach(false)]; ways.forEach((w, i) => { if (on[i]) { w.b.push(b); if (w.b.length > 60) w.b.shift(); } }); }
  }
  let bye = null, byeN = null; setInterval(async () => { const r = R; if (!r?.key) { bye = byeN = null; return; } try { const u = await r.seal({ k: 'b', q: b64(pub) }), n = r.reach(false) ? await note(r.id + '/h', u) : null; if (R === r) { bye = u; byeN = n; } } catch { } }, 3000);      // the farewell lies ready, as there is no time to write it when the page closes
  addEventListener('pagehide', () => { if (!R) return; for (const p of R.P.values()) R.tell(p, { k: 'b' }); for (const l of L) if (l.i < 3) { if (bye) l.say(R.id + '/h', bye); } else if (byeN) l.put(byeN); });

  const room = Object.freeze({
    presence, peers: () => snap, onPeers: (f, e) => { const h = { f, e }; H.add(h); tell(); return () => { H.delete(h); }; }, connected: () => live, onConnection: f => { CON.add(f); later(() => f(live), 1); return () => { CON.delete(f); }; }, emit: () => Promise.reject(fail('not_permitted')), on: () => () => { },
    watch: code => { const c = norm(code); watched = c; if (c) { notes(); need(c).then(b => { if (watched === c && b !== R) b.poke(); }).catch(() => { }); } tidy(); }
  });
  const saver = Object.freeze({
    async save({ filename, data }) { // a phone offers to send or keep the picture, a computer downloads it
      const blob = data instanceof Blob ? data : new Blob([data]); if (matchMedia('(pointer:coarse)').matches && navigator.canShare) { const f = new File([blob], filename, { type: blob.type || 'image/jpeg' }); if (navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return { status: 'saved' }; } catch (e) { if (e?.name === 'AbortError') throw fail('declined'); } }
      const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); later(() => URL.revokeObjectURL(u), 30000); return { status: 'saved' };
    }
  });
  let begun = null; const start = () => begun ||= (async () => { BROKERS.forEach((u, i) => L.push(new Line(u, i))); if (location.hash.startsWith('#meet')) notes(); later(() => { if (!(mask() & FAST)) notes(); }, 3500); await born; while (!await up1(60000)); own(); tidy(); return room; })();
  window.claude = Object.freeze({ use: async n => n === 'room' ? start() : n === 'downloads' ? saver : null, web: Object.freeze({ link: SITE, open: OPEN }) });
  if (DBG) window.netlog = { log, get lines() { const o = Array(7).fill(null); for (const l of L) o[l.i] = l.up; return o; }, get R() { return R; }, BUS, L, get id() { return id; }, ALL, notes };
})();

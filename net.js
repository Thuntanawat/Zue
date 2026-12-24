// The public copy of the page: people meet here without an account and without a server of our own.
// Everybody in a room listens to one line on free public message brokers (MQTT over WebSocket). What travels there is encrypted with a key made from
// the name of the room and signed by the sender. In rooms with a private name the devices then connect to each other directly and stop using the brokers.
// Nothing is stored on the way. The page sees the same small interface as inside Claude: use('room'), use('downloads').
(() => {
  'use strict';
  const OPEN = 'ห้องรวม', SITE = location.origin + location.pathname.replace(/index\.html$/, ''), BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/'], ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const MAXP = 24, DIRECT = 12, GONE = 22000, te = new TextEncoder(), td = new TextDecoder(), now = () => performance.now(), later = (f, t) => setTimeout(f, t), wait = t => new Promise(r => setTimeout(r, t)), rnd = n => crypto.getRandomValues(new Uint8Array(n)), hex = u => [...u].map(v => v.toString(16).padStart(2, '0')).join(''), b64 = u => btoa(String.fromCharCode(...u)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), sub = crypto.subtle, fail = (code, m) => Object.assign(Error(m || code), { code }), norm = c => String(c || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 24), glue = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const log = { in: 0, out: 0, bad: 0, direct: 0 }, DBG = location.search.includes('dbg') || !!document.documentElement.dataset.check;

  /* ---------- the lines: the few packets of MQTT 3.1.1 that are needed ---------- */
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
    got(h, b) { const t = h >> 4; if (t === 2) { if (b[1] === 0) this.ready(); else this.w.close(); } else if (t === 3 && b.length > 2) { const n = b[0] << 8 | b[1], topic = td.decode(b.subarray(2, 2 + n)), at = 2 + n + (h >> 1 & 3 ? 2 : 0); if (b.length - at < 24000) for (const r of BUS.values()) if (r.id && topic.startsWith(r.id)) r.hear(b.slice(at), this.i); } }
  }
  const L = [], CON = new Set(); let live = false, firstUp; const isUp = new Promise(r => { firstUp = r; }), mask = () => L.reduce((m, l) => m | (l.up ? 1 << l.i : 0), 0);
  function lines() { const u = L.some(l => l.up); if (u) { firstUp(); if (R) R.hello(0); } if (u !== live) { live = u; for (const f of CON) try { f(u); } catch { } } }

  /* ---------- who one is: a key made for this visit, its short print is the name on the line ---------- */
  let K = null, pub = null, id = '', seq = 0; const print = async p => hex(new Uint8Array(await sub.digest('SHA-256', p)).subarray(0, 10)), SIG = { name: 'ECDSA', hash: 'SHA-256' }, EC = { name: 'ECDSA', namedCurve: 'P-256' };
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
  const BUS = new Map(); let R = null, watched = ''; // BUS: rooms one listens to; R: the one one is in
  const KEYS = new Set('s l n k j p c e g x i t h z'.split(' ')), okay = p => { if (!p || typeof p !== 'object' || Array.isArray(p)) return null; const o = {}; let n = 0; for (const k in p) if (KEYS.has(k)) { o[k] = p[k]; n += JSON.stringify(p[k] ?? null).length; } return n < 6000 ? o : null; }, piece = b => Array.isArray(b) && b.length === 4 && JSON.stringify(b).length < 1300 ? b : null;
  class Bus {
    constructor(code) { this.code = code; this.P = new Map(); this.Q = Promise.resolve(); this.id = ''; this.key = null; this.n = 0; this.open = code === norm(OPEN); this.made = this.make(); BUS.set(code, this); }
    async make() { await born; const k = await sub.importKey('raw', te.encode(this.code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('twin-walk/1'), iterations: 150000 }, k, 384)); this.key = await sub.importKey('raw', b.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); if (BUS.get(this.code) !== this) return; this.id = 'tw1/' + hex(b.subarray(32)); for (const l of L) l.listen(this.id + '/h'); this.tune(); }
    tune() { if (!this.id) return; for (const l of L) this === R ? l.listen(this.id + '/u') : l.deaf(this.id + '/u'); }      // places and words only for those who are in the room
    async send(m, all) { // sign, encrypt, hand to the brokers
      if (!this.key) return; m.f = id; m.n = ++seq; const j = te.encode(JSON.stringify(m)), s = new Uint8Array(await sub.sign(SIG, K.privateKey, glue(te.encode(this.id), j))), iv = rnd(12), c = new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, this.key, glue(s, j))), u = glue(iv, c), t = this.id + (m.k === 'u' ? '/u' : '/h'); let to = L.filter(l => l.up); if (!all) { let c0 = mask(); for (const p of this.P.values()) if (!p.d) c0 &= p.m || 7; if (c0) to = [L[31 - Math.clz32(c0 & -c0)]]; } for (const l of to) if (l.say(t, u)) log.out++;
    }
    hear(u, line) { if (++this.n > 400) return; this.Q = this.Q.then(() => this.read(u, line)).catch(() => { log.bad++; }).finally(() => { this.n--; }); }
    async read(u, line) {
      const c = new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, this.key, u.subarray(12))), j = c.subarray(64), m = JSON.parse(td.decode(j)); if (m.f === id || typeof m.f !== 'string' || !/^[0-9a-f]{20}$/.test(m.f)) return; let p = this.P.get(m.f), key = p?.key || STR.get(m.f);
      if (!key) { if (typeof m.q !== 'string') { this.poke(); return; } const q = unb64(m.q); if (q.length !== 65 || await print(q) !== m.f) return; key = await sub.importKey('raw', q, EC, false, ['verify']); STR.set(m.f, key); if (STR.size > 300) STR.delete(STR.keys().next().value); }
      if (!await sub.verify(SIG, key, c.subarray(0, 64), glue(te.encode(this.id), j))) throw Error('sign'); log.in++; this.act(m, key, false);
    }
    poke() { if (this.pt) return; this.pt = later(() => { this.pt = 0; this.send({ k: 'q', q: b64(pub) }, true); }, 300 + Math.random() * 500); }      // somebody unknown speaks: ask everybody to say who they are
    act(m, key, d) {
      let p = this.P.get(m.f); if (m.k === 'q') { if (this === R) this.hello(80 + Math.random() * 420); return; }
      if (m.k === 'b') { if (p) this.drop(p); return; }
      if (m.k === 'h') { const q = okay(m.p); if (!q) return; q.s = this.code; if (!p) { if (this.P.size >= MAXP + 6) return; p = { id: m.f, key, last: 0, st: {}, m: 7, fail: 0, sig: new Set() }; this.P.set(m.f, p); if (this === R && !m.r) this.hello(60 + Math.random() * 300); } p.seen = now(); if (Number.isInteger(m.m)) p.m = m.m & 7; if (m.n > p.last) { p.last = m.n; const s = JSON.stringify(q); if (s !== p.js) { p.js = s; p.st = q; show(p.id, { ...q }); } } if (this === R) this.call(p); return; }
      if (!p) { this.poke(); return; } p.seen = now(); if (m.k === 'u') { if (!d && p.d) return; if (m.n <= p.last) return; p.last = m.n; const q = okay(m.u || {}); if (q) { let any = false; for (const k in q) { if (k === 's') continue; any = true; if (q[k] === null) delete p.st[k]; else p.st[k] = q[k]; } if (any) { p.js = ''; show(p.id, { ...p.st }); } } if (Array.isArray(m.b)) for (const b of m.b.slice(0, 40)) if (piece(b)) { if (dirty.updated.has(p.id) || dirty.joined.has(p.id)) spread(); show(p.id, { ...p.st, b }); } return; }
      if ((m.k === 's' || m.k === 'c') && m.to === id && this === R && !p.sig.has(m.n)) { p.sig.add(m.n); this.signal(p, m).catch(() => { }); }
    }
    hello(t, r) { if (this.ht) return; this.ht = later(() => { this.ht = 0; if (this !== R) return; this.at = now(); this.send(this.card(r), true); }, t); }
    card(r) { return { k: 'h', q: b64(pub), m: mask(), p: { ...me, s: this.code }, r }; }      // who one is and everything one shows
    drop(p) { if (this.P.get(p.id) !== p) return; this.P.delete(p.id); this.cut(p); hide(p.id); }
    cut(p) { p.d = false; const c = p.pc; p.pc = p.dc = null; if (c) try { c.close(); } catch { } }
    leave() { for (const p of this.P.values()) this.cut(p); }
    close() { BUS.delete(this.code); for (const p of [...this.P.values()]) this.drop(p); if (this.id) for (const l of L) { l.deaf(this.id + '/h'); l.deaf(this.id + '/u'); } }

    /* direct lines between devices, only in rooms with a private name; the one with the smaller print calls */
    call(p) { if (this.open || p.pc || p.d || id > p.id || p.fail > 3 || now() < (p.again || 0) || !window.RTCPeerConnection || [...this.P.values()].filter(q => q.pc).length >= DIRECT) return; const c = this.wire(p); (async () => { await c.setLocalDescription(await c.createOffer()); await this.gather(c); if (p.pc !== c) return; await this.send(this.card(1), true); if (p.pc === c) this.send({ k: 's', to: p.id, d: { type: c.localDescription.type, sdp: c.localDescription.sdp } }, true); })().catch(() => this.cut(p)); }
    gather(c) { return Promise.race([wait(1300), new Promise(r => { if (c.iceGatheringState === 'complete') r(); c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') r(); }); })]).then(() => { c.told = true; }); }
    wire(p) {
      this.cut(p); const c = p.pc = new RTCPeerConnection({ iceServers: ICE }), d = p.dc = c.createDataChannel('w', { negotiated: true, id: 1 }), bad = () => { if (p.pc !== c) return; const was = p.d; this.cut(p); p.fail++; p.again = now() + 9000 * p.fail; if (was) { p.seen = Math.min(p.seen, now() - GONE + 8000); this.hello(0); } }; c.onicecandidate = e => { if (e.candidate && c.told && p.pc === c) this.send({ k: 'c', to: p.id, c: e.candidate.toJSON() }, true); }; c.onconnectionstatechange = () => { if (c.connectionState === 'failed' || c.connectionState === 'closed') bad(); }; later(() => { if (p.pc === c && !p.d) bad(); }, 16000);
      d.onopen = () => { if (p.pc !== c) return; p.d = true; p.fail = 0; log.direct++; p.seen = now(); this.tell(p, this.card(1)); }; d.onclose = bad; d.onmessage = e => { if (p.pc !== c || typeof e.data !== 'string' || e.data.length > 90000) return; try { const m = JSON.parse(e.data); m.f = p.id; if ('hubab'.includes(m.k)) { log.in++; if (m.k === 'a') p.seen = now(); else this.act(m, p.key, true); } } catch { log.bad++; } }; return c;
    }
    async signal(p, m) { if (this.open) return; if (m.k === 'c') { await p.pc?.addIceCandidate(m.c).catch(() => { }); return; } const d = m.d; if (!d || typeof d.sdp !== 'string' || d.sdp.length > 9000) return; if (d.type === 'offer') { if (id < p.id) return; const c = this.wire(p); await c.setRemoteDescription(d); await c.setLocalDescription(await c.createAnswer()); await this.gather(c); if (p.pc === c) this.send({ k: 's', to: p.id, d: { type: c.localDescription.type, sdp: c.localDescription.sdp } }, true); } else if (d.type === 'answer' && p.pc && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription(d); }
    tell(p, m) { if (!p.d || p.dc?.readyState !== 'open' || p.dc.bufferedAmount > 800000) return; m.n = ++seq; try { p.dc.send(JSON.stringify(m)); log.out++; } catch { } }
  }
  const STR = new Map(); // keys of people met on this visit

  /* ---------- the own words and steps go out in small parcels ---------- */
  let A = {}, B = {}, qa = [], qb = [], ta = 0, tb = 0, beat = 0, tick0 = now(); // A for the direct lines, B for the brokers
  function pulse() {
    const t = now(), gap = t - tick0; tick0 = t; if (gap > 4000) for (const b of BUS.values()) for (const p of b.P.values()) p.seen += gap;      // the page was asleep, not the others
    if (R) {
      const all = [...R.P.values()], near = all.filter(p => p.d), far = all.length - near.length;
      if (t > ta && (qa.length || Object.keys(A).length)) { ta = t + 60; const m = { k: 'u', u: A }; if (qa.length) m.b = qa.splice(0, 12); A = {}; for (const p of near) R.tell(p, { ...m }); }
      if (t > tb && (qb.length || Object.keys(B).length)) { const q = R; tb = t + 140 + 12 * far; const m = { k: 'u', u: B }; if (qb.length) m.b = qb.splice(0, 3); B = {}; if (far) q.send(m); else if (qb.length) qb = []; }
      if (t > beat) { beat = t + 4500 + Math.random() * 1500; for (const p of near) R.tell(p, { k: 'a' }); if (far || t - (R.at || 0) > 14000) R.hello(0, 1); }
    }
    for (const b of BUS.values()) for (const p of [...b.P.values()]) if (t - p.seen > GONE + (b === R ? 0 : 9000)) b.drop(p);
  }
  setInterval(pulse, 33);
  const need = async code => { const c = norm(code), b = BUS.get(c) || new Bus(c); await b.made; return b; };
  function tidy() { for (const b of [...BUS.values()]) if (b !== R && b.code !== watched && (R || !b.open)) b.close(); if (!R && !BUS.has(norm(OPEN))) need(OPEN).then(b => { if (BUS.get(b.code) === b) b.poke(); }).catch(() => { }); }
  async function presence(patch) {
    if (!patch || typeof patch !== 'object') throw fail('invalid_argument'); await born; const b = patch.b, q = okay(patch); if (!q) throw fail('invalid_argument', 'too large');
    if ('s' in q) { const c = norm(q.s); if (!c) { const r = R; if (r) { for (const p of r.P.values()) r.tell(p, { k: 'b' }); r.send({ k: 'b', q: b64(pub) }, true); r.leave(); R = null; r.tune(); } me = {}; A = {}; B = {}; qa = []; qb = []; own(); tidy(); return; }
      if (!R || R.code !== c) { if (R) await presence({ s: null }); if (!live) await Promise.race([isUp, wait(9000)]); if (!live) throw fail('unavailable'); const r = await need(c); if (r.P.size >= MAXP) throw fail('limit_reached'); R = r; r.at = 0; r.tune(); for (const p of r.P.values()) { p.fail = 0; p.again = 0; } tidy(); } }
    for (const k in q) { if (q[k] === null) delete me[k]; else if (q[k] !== undefined) me[k] = JSON.parse(JSON.stringify(q[k])); if (R) A[k] = B[k] = q[k] === undefined ? null : q[k]; } delete A.s; delete B.s; own(); if ('s' in q && R) { R.hello(0); beat = now() + 2500; for (const p of R.P.values()) R.call(p); }
    if (b && piece(b) && R) { if ([...R.P.values()].some(p => p.d)) qa.push(b); if ([...R.P.values()].some(p => !p.d)) qb.push(b); if (qb.length > 30) qb.shift(); if (qa.length > 60) qa.shift(); }
  }
  addEventListener('pagehide', () => { if (!R) return; for (const p of R.P.values()) R.tell(p, { k: 'b' }); if (bye) for (const l of L) l.say(R.id + '/h', bye); });
  let bye = null; setInterval(async () => { const r = R; if (!r?.key) { bye = null; return; } try { const j = te.encode(JSON.stringify({ k: 'b', f: id, n: ++seq, q: b64(pub) })), s = new Uint8Array(await sub.sign(SIG, K.privateKey, glue(te.encode(r.id), j))), iv = rnd(12), c = new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, r.key, glue(s, j))); if (R === r) bye = glue(iv, c); } catch { } }, 3000);      // the farewell lies ready, as there is no time to write it when the page closes

  const room = Object.freeze({
    presence, peers: () => snap, onPeers: (f, e) => { const h = { f, e }; H.add(h); tell(); return () => { H.delete(h); }; }, connected: () => live, onConnection: f => { CON.add(f); later(() => f(live), 1); return () => { CON.delete(f); }; }, emit: () => Promise.reject(fail('not_permitted')), on: () => () => { },
    watch: code => { const c = norm(code); watched = c; if (c) need(c).then(b => { if (watched === c && b !== R) b.poke(); }).catch(() => { }); tidy(); }
  });
  const saver = Object.freeze({
    async save({ filename, data }) { // a phone offers to send or keep the picture, a computer downloads it
      const blob = data instanceof Blob ? data : new Blob([data]); if (matchMedia('(pointer:coarse)').matches && navigator.canShare) { const f = new File([blob], filename, { type: blob.type || 'image/jpeg' }); if (navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return { status: 'saved' }; } catch (e) { if (e?.name === 'AbortError') throw fail('declined'); } }
      const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); later(() => URL.revokeObjectURL(u), 30000); return { status: 'saved' };
    }
  });
  let begun = null; const start = () => begun ||= (async () => { BROKERS.forEach((u, i) => L.push(new Line(u, i))); await Promise.all([born, isUp]); own(); tidy(); return room; })();
  window.claude = Object.freeze({ use: async n => n === 'room' ? start() : n === 'downloads' ? saver : null, web: Object.freeze({ link: SITE, open: OPEN }) });
  if (DBG) window.netlog = { log, get lines() { return L.map(l => l.up); }, get R() { return R; }, BUS, get id() { return id; }, ALL };
})();

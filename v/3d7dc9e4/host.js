// The host of the AutoX floor: an AI figure of the CEO beside his desk. He greets who comes, talks, shakes hands, takes presents and wishes people well.
// Each device works out his answers by itself from what was asked in the room, so no words of his ever come from somebody else's device.
import { fetchFigure, figure, Figure, drawFigure, turn, SHAKE } from './figure.js';
import * as TH from './things.js';
import { fest } from './fest.js';
import { desk } from './desk.js';
import { clean, hello, bye, answer, careful, topic, wish, occasion, BRIEF } from './talk.js';
import { log } from './log.js';
const $ = s => document.querySelector(s), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }, R2D = 180 / Math.PI;
const AT = { lv: 'WA-6', a: 65.55, b: 76.62, yaw: -2.75 }, SEE = 34, FAR = 1.95, WHO = 'คุณมาณพ (AI จำลอง)', DESK = [66.071, 74.735]; // where he stands; the middle of his desk
const TOP = [-.62, -.36, .36, .62, -.08].map(s => { const x = -.5 * s - .27 * .866, y = -.866 * s + .27 * .5; return [DESK[0] + .866 * x + .5 * y, DESK[1] - .5 * x + .866 * y]; }); // free places along the visitors' edge of the desk
let A = null, M = null, F = null, X = null, now = 0, tick = 0, line = null, mind = null, hand = null, take = null, prop = null, open = false, festWas = -1, waiAt = 0, laid = 0, idle = 0, seen = false; const G = new Map(), Q = [], list = [];

/* ---------- the people round him ---------- */
const at = id => { if (id === 'me') return A.L.id === AT.lv ? [A.cam.a, A.cam.b, A.cam.z] : null; const p = M.P.get(id); return p && p.on && p.lv === AT.lv && !M.hidden(id) ? [p.g.a, p.g.b, (p.g.top || p.g.z + 1.74) - .13] : null; }, far = id => { const p = at(id); return p && F ? Math.hypot(p[0] - F.a, p[1] - F.b) : 1e9; };
const rec = id => { let r = G.get(id); if (!r) G.set(id, r = { id, x: {}, met: -1e9, gone: -1e9, off: true, said: 0, d: 1e9 }); r.name = clean(id === 'me' ? (M.on() ? M.name() : '') : M.P.get(id)?.name || '').slice(0, 24); if (r.name === 'ผู้มาเยือน') r.name = ''; return r; };
const ctx = r => Object.assign(r.x, { d: new Date(), fest: fest.on, teams: A.L.desks?.teams || r.x.teams || [], name: r.own || r.name });
function sense() { // who comes, who goes
  for (const [id, r] of G) if (id !== 'me' && !M.P.has(id)) G.delete(id); else if (!at(id)) { r.d = 1e9; if (!r.off) { r.off = true; r.gone = now; } }
  for (const id of ['me', ...M.shown().map(p => p.id)]) {
    const p = at(id); if (!p) continue; const r = rec(id), d = r.d = Math.hypot(p[0] - F.a, p[1] - F.b); if (d > 7) { if (!r.off) { r.off = true; r.gone = now; if (r.said && !r.bye && d < 16) { r.bye = true; put(r, { ...bye(ctx(r)), act: 'wai' }, .1, 'bye'); } } continue; }
    if (r.off && d < 4.3 && Math.abs(turn(AT.yaw, Math.atan2(p[1] - F.b, p[0] - F.a))) < 2.1 && A.los(p[0], p[1], F.a, F.b) > d - .65) { r.off = false; const again = r.met > -1e8; if (again && now - r.gone < 45) continue; r.met = now; r.bye = false; if (id !== 'me' && now - (sense.t ?? -99) < 7) { F.nodW = .9; continue; } sense.t = now; put(r, hello({ name: r.own || r.name, d: new Date(), fest: fest.on, again }), .25, 'hello'); }
  }
  if (festWas !== fest.on) { const f = fest.on; if (festWas >= 0 && f) { const r = [...G.values()].filter(r => !r.off && r.d < 6).sort((a, b) => a.d - b.d)[0]; if (r) put(r, { t: wish(occasion(new Date(), f), new Date(), 1), mood: 'joy', act: 'wai' }, .8, 'wish'); } festWas = f; }
}

/* ---------- words ---------- */
function put(r, a, wait, kind) { const n = { r, a, at: now + wait, kind, me: r.id === 'me' }; if (n.me) { if (kind !== 'hello') for (let i = Q.length; i--;) if (Q[i].me && Q[i].kind === 'hello') Q.splice(i, 1); let i = 0; while (i < Q.length && Q[i].me) i++; Q.splice(i, 0, n); } else { if (Q.length > 5) Q.pop(); Q.push(n); } }
function ask(id, text, n) { // somebody says something to him
  const r = rec(id), x = ctx(r); x.school = id === 'me' ? M.school() : M.P.get(id)?.school || 0; x.lessons = M.lessons() || 99; if (n) x.turn = n - 1; const had = x.name, a = answer(text, x); if (x.name !== had) r.own = x.name; r.said++; r.bye = !!a.leave; mind = { id, until: now + 20 }; put(r, a, .45 + Math.min(.9, text.length * .012), 'answer'); return a;
}
function say(n) {
  const { r, a, me } = n, len = [...a.t].length, secs = clamp(len / 14.5, 1.1, 14); line = { t: a.t, id: r.id, me, end: now + secs, until: now + secs + clamp(len * .022, 1.7, 4) + (a.hold || 0), mood: a.mood || 'warm' }; F.mood = line.mood; F.speak(a.t, secs); if (a.act) act(a.act); mind = { id: r.id, until: now + secs + 14 };
  if (a.do === 'shake') shake(r.id); if (me) { heard(a.t, a.chips, n.kind); if (n.kind === 'answer') A.sound?.ping?.(); } if (!(me && open) && (low() || n.kind !== 'hello') && far('me') < 13) M.say(a.t, WHO);
}
const low = () => A.small && !open && far('me') < 4.6;      // on a phone, near him: his words stand below, so that they do not cover his face
const act = n => { if (n === 'wai') F.waiT = 1.95; else if (n === 'nod') F.nodW = .9; else if (n !== 'talk') F.act(n); }, hush = () => { F?.hush(); line = null; };
function talking() { const n = Q[0]; if (n && now >= n.at && (!line || now > line.end + (n.me === line.me ? .1 : .5) || n.me && !line.me)) { Q.shift(); say(n); } else if (line && now > line.until) line = null; if (!line && !hand) F.mood = Q.length ? (Q[0].a.mood === 'think' ? 'think' : 'listen') : mind && now < mind.until ? 'warm' : [...G.values()].some(r => r.d < 6) ? 'warm' : 'calm'; else if (line && now > line.end + .9 && line.mood === 'laugh') F.mood = 'joy'; }

/* ---------- where he looks and turns ---------- */
function attend(dt) {
  let id = hand?.id || take?.id || (line ? line.id : null) || (mind && now < mind.until && far(mind.id) < 7 ? mind.id : null); if (!id || !at(id)) { id = null; let m = 5.6; for (const r of G.values()) if (r.d < m && at(r.id)) { m = r.d; id = r.id; } } const p = id && at(id);
  if (p) { F.look = p; idle = 0; for (const a of F.acts) if (a.n === 'think') a.end = Math.min(a.end, a.t + .7); } else if ((idle -= dt) < 0) { idle = 3 + Math.random() * 6; const k = Math.random(), c = AT.yaw; F.look = k < .35 ? null : k < .6 ? [DESK[0], DESK[1], F.z + .8] : [F.a + Math.cos(c + (k - .8) * 3.4) * 5, F.b + Math.sin(c + (k - .8) * 3.4) * 5, F.z + 1.45]; if (Math.random() < .12) F.act('think'); }
  const want = p ? AT.yaw + clamp(turn(AT.yaw, Math.atan2(p[1] - AT.b, p[0] - AT.a)) * (hand ? .9 : .45), -.8, .8) : AT.yaw, d = turn(F.yaw, want); if (Math.abs(d) > .02 || Math.abs(attend.v || 0) > .01) { attend.v = mix(attend.v || 0, clamp(d * 2.2, -.8, .8), 1 - Math.exp(-dt * 5)); F.yaw += attend.v * dt; }
}

/* ---------- hands: a handshake, a wai, presents ---------- */
function spot(r, p) { // a free place r metres in front of him, as near as can be to where one stands
  const y0 = clamp(turn(AT.yaw, Math.atan2(p[1] - F.b, p[0] - F.a)), -.75, .3); for (const o of [0, .17, -.17, .35, -.35, .55, -.55, .8, -.8]) { const y = AT.yaw + clamp(y0 + o, -.85, .4), a = F.a + Math.cos(y) * r, b = F.b + Math.sin(y) * r; if (A.free(a, b) > .15 && !M.shown().some(q => Math.hypot(q.g.a - a, q.g.b - b) < .55)) return [a, b]; } return null;
}
const walk = s => { const c = A.cam, d = Math.hypot(s[0] - c.a, s[1] - c.b); if (d < .12) return; A.path = d < 3 && A.los(c.a, c.b, ...s) > d ? [s] : A.route(...s) || [s]; };
function shake(id) {
  if (!F || hand && hand.id === 'me' && id !== 'me') return; const p = at(id); if (!p) return; if (id !== 'me') { hand = { id, t: 0, on: true }; return; }
  const s = spot(.88, p); if (!s) { M.note('ตรงนี้แคบไป ขยับมาด้านหน้าเขาก่อน'); return; } hand = { id, t: 0, on: false, s }; walk(s);
}
function clasping(dt) {
  if (waiAt && now > waiAt) { waiAt = 0; F.waiT = 1.95; }
  if (hand) {
    hand.t += dt; const p = at(hand.id), g = hand.id === 'me' ? M.Me : M.P.get(hand.id)?.g; if (!p || !g) letGo(); else {
      const d = Math.hypot(p[0] - F.a, p[1] - F.b); if (!hand.on) { const c = A.cam, q = Math.hypot(hand.s[0] - c.a, hand.s[1] - c.b); if (q < .45) { A.path = []; const k = 1 - Math.exp(-dt * 5); c.a += (hand.s[0] - c.a) * k; c.b += (hand.s[1] - c.b) * k; } if (q < .05 || hand.t > 2.5 && !A.path.length && d > .62 && d < 1.12) { A.path = []; hand.on = true; hand.t = 0; document.body.classList.add('grip'); M.tell('o', word('shake')); if (!line || now > line.end) { const L = ['ยินดีที่ได้พบครับ', 'ขอบคุณที่แวะมาครับ', 'ยินดีครับ แล้วมาคุยกันอีกนะครับ']; put(rec('me'), { t: L[(M.Me.t * 10 | 0) % 3], mood: 'joy' }, .35, 'hand'); } } else if (hand.t > 6) { hand = null; M.note('เดินไปหาเขาไม่ถึง ลองขยับเข้าไปใกล้ๆ แล้วกดจับมืออีกครั้ง'); } }
      else { const k = Math.min(d * .54, .52) / d, q = [F.a + (p[0] - F.a) * k, F.b + (p[1] - F.b) * k, F.z + 1.08]; F.shakeAt = q; g.shakeAt = q; if (hand.id === 'me') g.yaw += turn(g.yaw, Math.atan2(F.b - p[1], F.a - p[0])) * (1 - Math.exp(-dt * 8)); if (hand.t > SHAKE.end) letGo(); }
    }
  }
  if (take) { take.t += dt; const p = at(take.id); if (!p) { take = null; F.takeAt = null; } else { const d = Math.max(.5, Math.hypot(p[0] - F.a, p[1] - F.b)), k = Math.min(.55, d * .5) / d; F.takeAt = take.t < 1.05 ? [F.a + (p[0] - F.a) * k, F.b + (p[1] - F.b) * k, F.z + 1.12] : null; if (take.t > .7 && !take.got) { take.got = true; if (take.k === 'gift' || take.k === 'rose') { prop = { k: take.k, until: now + 40 }; take.k === 'gift' ? fest.cheer(...F.hand) : fest.spark(...F.hand); } else if (take.thing) M.drop(take.thing, [...TOP[laid++ % TOP.length], A.floorAt(AT.lv, ...DESK) + .752]); } if (take.t > 1.15) take = null; } } if (prop && now > prop.until) prop = null; F.holding = prop ? prop.k : null;
}
function letGo() { document.body.classList.remove('grip'); if (!hand) return; if (hand.id === 'me' && hand.on && open) { const p = at('me'), s = p && spot(FAR, p); if (s) walk(s); } const g = hand.id === 'me' ? M.Me : M.P.get(hand.id)?.g; if (g) g.shakeAt = null; M.Me.shakeAt = null; F.shakeAt = null; hand = null; }
const THANKS = { gift: ['ขอบคุณมากครับ ตั้งใจมาให้ถึงที่เลย ขอให้ปีใหม่นี้เป็นปีที่ดีของคุณกับครอบครัวนะครับ', 'joy'], rose: ['ขอบคุณครับ ดอกไม้สวยมาก สุขสันต์วันวาเลนไทน์นะครับ', 'joy'], '': ['ขอบคุณครับ ผมวางไว้บนโต๊ะนี้นะครับ มีเรื่องอะไรอยากเล่าให้ฟังไหมครับ', 'joy'] };
function receive(id, k, thing) { take = { id, t: 0, k, thing }; const a = THANKS[k] || THANKS['']; put(rec(id), { t: a[0], mood: a[1], act: 'nod' }, .8, 'thanks'); mind = { id, until: now + 12 }; }
function greetHands(id) { mind = { id, until: now + 12 }; waiAt = now + .35; if (!line || now > line.end) put(rec(id), { t: 'สวัสดีครับ', mood: 'joy' }, .5, 'wai'); }

/* ---------- what goes to the others: a gesture made to him ---------- */
let seq = 0; const word = (n, arg = '') => [++seq, n, arg];

/* ---------- the pane ---------- */
const E = {}; let wait = null, chipsAt = null;
function heard(t, chips, kind) { wait?.remove(); wait = null; if (kind === 'hand' || kind === 'wai') chips = undefined; const p = el('p', 'he', t); E.log.append(p); while (E.log.children.length > 60) E.log.firstChild.remove(); if (chips !== undefined || kind === 'answer') chipsUp(chips); E.log.scrollTop = 1e6; }
function chipsUp(L) { chipsAt = L; const D = [{ s: 'AutoX ทำอะไร', q: 'AutoX ทำอะไร' }, { s: 'ขอคำแนะนำเรื่องงาน', q: 'ขอคำแนะนำเรื่องงาน' }, { s: 'อยากเสนอไอเดีย', q: 'อยากเสนอไอเดีย' }, { s: 'ขอพรหน่อย', q: 'ขอพรหน่อย' }]; const all = [...(L || []), ...D.filter(d => !(L || []).some(c => c.s === d.s))].slice(0, 5); E.chips.replaceChildren(...all.map(c => { const b = el('button', '', c.s); b.type = 'button'; b.onclick = () => c.q ? speak(c.q, true) : go(c.go); return b; })); E.chips.scrollLeft = 0; }
function go(g) { A.wake(); if (g === 'shake') { shake('me'); return; } if (g === 'bye' || g === 'wai') { host.run('wai'); if (g === 'bye') { rec('me').bye = true; setTimeout(() => { if (open) A.panels(null); }, 2100); } return; } const [k, v] = g.split(':'); if (k === 'panel') A.panels(v); if (k === 'team') { const t = A.L.desks?.teams.find(t => t.i === v); if (t) desk.test.go(t, true); } }
const keepIt = (q, a, k, h, c, m) => { const r = rec('me'); log.add({ q, a, k, h, c, m, names: [r.name, r.own] }); }, keepSet = (q, a, c) => keepIt(q, a.t, a.id, /^(none|en0)$/.test(a.id) ? 'none' : 'set', c, a.mood);      // for the maker; the visitor has been told (log.js)
function speak(text, chip) { // one's own words to him
  const t = clean(text).slice(0, 160); if (!t || !F) return; E.log.append(el('p', 'me', t)); wait?.remove(); wait = el('p', 'he wait', '…'); E.log.append(wait); E.log.scrollTop = 1e6; const r = rec('me'); M.Me.talk = clamp(1.2 + t.length * .06, 1.5, 6); if (line?.me && now < line.end) hush(); const c = chip === true ? 'chip' : 'typed'; if (free.on && !careful(t)) { M.talk(3, ''); free.ask(t, c); return; } M.talk(2, t, (r.x.turn || 0) + 1); keepSet(t, ask('me', t), c);
}
const noteText = () => { E.note.textContent = free.on ? 'คุยอิสระ: Claude เป็นผู้ตอบ ใช้โควตาในบัญชี Claude ของคุณ คนในห้องไม่เห็นบทสนทนานี้ ไม่ใช่คำพูดหรือความเห็นของคุณมาณพ' : 'คำตอบสร้างโดย AI ไม่ใช่คำพูดหรือความเห็นของคุณมาณพ' + (M.on() ? ' คนในห้องที่ยืนใกล้ๆ เห็นบทสนทนานี้ด้วย' : ''); log.line(E.note); };
function show() { if (!F) return; if ($('#host').hidden) A.panels('host'); }
function opened() { const h = $('#host'), o = !h.hidden; if (o === open) return; open = o; document.body.classList.toggle('hosting', o); if (o) { log.tell(E.log); noteText(); E.free.hidden = !free.can; chipsUp(chipsAt); const r = rec('me'), p = at('me'), d = far('me'); if (r.met < 0 || now - r.met > 900) { r.met = now; r.off = false; put(r, hello({ name: r.own || r.name, d: new Date(), fest: fest.on, again: r.met > 0 && r.said > 0 }), .2, 'hello'); } mind = { id: 'me', until: now + 30 }; if (p && (d > FAR + .45 || d < FAR - .5)) { const s = spot(FAR, p); if (s) walk(s); } E.log.scrollTop = 1e6; if (!A.coarse) setTimeout(() => E.say.focus({ preventScroll: true }), 60); } else { free.stop(); E.say.blur(); } }
let tall0 = innerHeight; const lift = () => { const vv = window.visualViewport, h = $('#host'), on = A.coarse && document.activeElement === E.say; h.classList.toggle('typing', on); if (!on) { h.style.bottom = ''; tall0 = innerHeight; return; } const k = vv ? innerHeight - vv.height - vv.offsetTop : 0; h.style.bottom = k > 80 ? k + 6 + 'px' : tall0 - innerHeight > 120 ? '6px' : '52%'; E.log.scrollTop = 1e6; };      // above the keyboard, also where the page is not told about it

/* ---------- free talk: only on the page inside Claude, only for the one who asks, on his own account ---------- */
const free = {
  can: false, on: false, fn: null, turns: [], stopper: null,
  async find() { if (window.claude?.web || !window.claude?.use) return; try { this.fn = await window.claude.use('sample'); } catch { this.fn = null; } this.can = !!this.fn; E.free.hidden = !this.can; $('#hfreesay').hidden = !this.can; },
  set(v) { this.on = v && this.can; E.free.setAttribute('aria-pressed', this.on); E.free.textContent = this.on ? 'เลิกคุยอิสระ' : 'คุยอิสระ'; noteText(); if (!this.on) this.stop(); }, stop() { this.stopper?.abort(); this.stopper = null; },
  read(t) { const m = t.match(/^\s*(calm|warm|joy|laugh|think|care|firm|wonder)\b[\s:.\n-]*/i); return [m ? m[1].toLowerCase() : 'warm', (m ? t.slice(m[0].length) : /^\s*[a-z]{0,6}$/i.test(t) ? '' : t).replace(/[*_#`>]+/g, '').replace(/\s+/g, ' ').trim()]; },
  async ask(q, c0) {
    const r = rec('me'), x = ctx(r), c = new AbortController(); this.stop(); this.stopper = c; this.turns.push({ role: 'user', content: q }); this.turns = this.turns.slice(-12); while (this.turns[0]?.role !== 'user') this.turns.shift(); F.mood = 'think'; mind = { id: 'me', until: now + 90 }; r.said++; wait.textContent = 'กำลังคิด'; const w = wait; let shown = false;
    try { const o = await this.fn([{ role: 'user', content: BRIEF(x) }, ...this.turns], { cache: false, signal: c.signal, onText: ({ text }) => { const [m, t] = this.read(text); if (!t) return; if (!shown) { shown = true; F.mood = m; } if (w.isConnected) { w.classList.remove('wait'); w.textContent = t; E.log.scrollTop = 1e6; } } }); let [m, t] = this.read(o.text); if (/\d[\d.,]*\s*(%|เปอร์เซ็นต์|บาท)/.test(t) && !/\d[\d.,]*\s*(%|เปอร์เซ็นต์|บาท)/.test(q)) t = 'เรื่องตัวเลขผมไม่ขอบอกเองครับ ให้ดูจากประกาศทางการหรือถามทีมที่ดูแล จะได้ข้อมูลที่ถูกต้องที่สุด'; if (!t) throw { code: 'empty_completion' }; this.turns.push({ role: 'assistant', content: t }); if (w === wait) { w.remove(); wait = null; } else w.remove(); put(r, { t, mood: m, act: /^(สวัสดี|ยินดี)/.test(t) ? 'wai' : undefined }, 0, 'answer'); keepIt(q, t, topic(q), 'claude', c0, m); }
    catch (e) { this.turns.pop(); if (e?.code === 'cancelled') { w.remove(); return; } if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) { this.can = false; E.free.hidden = true; this.set(false); } M.note(e?.code === 'rate_limited' ? 'คุยอิสระใช้โควตาครบแล้ว ตอนนี้ตอบแบบปกติแทน' : 'คุยอิสระยังใช้ไม่ได้ ตอนนี้ตอบแบบปกติแทน'); if (w.isConnected) { w.textContent = '…'; w.classList.add('wait'); wait = w; } keepSet(q, ask('me', q), c0); }
  }
};

/* ---------- the eyes of the visitor while they talk ---------- */
const cam = { on: false, fov: 70, y: 0, p: 0, own: false };
function frame(dt) {
  const c = A.cam, grip = hand?.id === 'me' && hand.on; if (!open && !(hand?.id === 'me')) { if (cam.on) { c.fov += (cam.fov - c.fov) * (1 - Math.exp(-dt * 5)); if (Math.abs(c.fov - cam.fov) < .3) { c.fov = cam.fov; cam.on = false; } } return; }
  if (!cam.on) { cam.on = true; cam.fov = c.fov; cam.own = false; } else if (Math.abs(turn(cam.y, c.yaw)) > .003 || Math.abs(cam.p - c.pitch) > .003) cam.own = true; if (grip) cam.own = false; if (cam.own) { cam.y = c.yaw; cam.p = c.pitch; return; }
  const W = innerWidth, H = innerHeight, r = open && !grip ? $('#host').getBoundingClientRect() : null, low = W < 760; let x1 = W, y0 = low ? 70 : 40, y1 = H; if (r) low ? y1 = Math.max(y0 + 120, r.top) : x1 = r.left; const [a, b, z] = F.eyes || [F.a, F.b, F.z + 1.62], d = Math.max(.7, Math.hypot(a - c.a, b - c.b)), third = A.third() ? 2.2 : 0, dd = d + third;
  const face = r && low && y1 - y0 < 200, span = face ? .40 : low ? .86 : 1.05, fov = grip ? (third ? 62 : W < H ? 78 : 74) : clamp(2 * Math.atan(span * H / (y1 - y0) / 2 / dd) * R2D, 30, 80), T = Math.tan(fov / R2D / 2), xn = x1 / W - 1, yn = 1 - (y0 + y1) / H, look = grip && !third ? z - .30 * d - .16 : z - (face ? .01 : low ? .25 : .30), k = 1 - Math.exp(-dt * (grip ? 6 : 4));
  c.fov += (fov - c.fov) * k; c.yaw += turn(c.yaw, Math.atan2(b - c.b, a - c.a) + Math.atan(xn * T * W / H)) * k; c.pitch += (Math.atan2(look - c.z, d) - Math.atan(yn * T) - c.pitch) * k; cam.y = c.yaw; cam.p = c.pitch;
}

/* ---------- his name and his words over his head ---------- */
/** is any part of him in the picture? the graphics card counts it while he is drawn, so nobody ever sees him without the sign that he is an AI figure */
const sight = { q: null, wait: false, seen: null, of(draw) {
  const { gl } = A; this.q ||= gl.createQuery(); if (this.wait && gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) { this.seen = !!gl.getQueryParameter(this.q, gl.QUERY_RESULT); this.wait = false; } if (this.wait) { draw(); return; }
  gl.beginQuery(gl.ANY_SAMPLES_PASSED, this.q); draw(); gl.endQuery(gl.ANY_SAMPLES_PASSED); this.wait = true;
} };
let tag = null; function tags(project) {
  if (!tag) { tag = el('div', 'ceo'); const n = el('span', '', 'คุณมาณพ เสงี่ยมบุตร'); n.append(el('i', '', 'AI จำลอง')); tag.append(el('q'), n, el('small', '', 'CEO AutoX')); $('#folk').append(tag); } const c = A.cam, d = F ? Math.hypot(F.a - c.a, F.b - c.b) : 99, here = F && A.L.id === AT.lv && !A.busy && d < 40, s = here ? project(F.a, F.b, F.top + .08) || project(F.a, F.b, F.z + 1) || project(F.a, F.b, F.z + .1) : null;
  if (!s || (sight.seen === null ? s.x < -120 || s.x > innerWidth + 120 || d > 2 && A.los(c.a, c.b, F.a, F.b) < d - 1.2 : !sight.seen)) { tag.hidden = true; return; } const q = tag.firstChild, busy = Q[0] && !Q[0].me && now < Q[0].at, t = line && !(open && line.me) ? low() ? '' : line.t : busy && !line ? '…' : ''; q.hidden = !t; tag.hidden = false; if (q.textContent !== t) { q.textContent = t; tag.w = 0; } if (!tag.w) { tag.w = tag.offsetWidth / 2; tag.h = tag.offsetHeight; }
  const X = clamp(s.x, tag.w + 8, Math.max(tag.w + 9, innerWidth - tag.w - (A.small && !open ? 62 : 8))); tag.style.transform = `translate(${X.toFixed(1)}px,${Math.max(s.y, t ? tag.h + 66 : 60).toFixed(1)}px) translate(-50%,-100%)`; tag.style.opacity = clamp((40 - d) / 6, 0, 1).toFixed(2); tag.lastChild.hidden = d > 12 || !!t; tag.classList.toggle('mini', open);
}

export const host = {
  at: AT, get fig() { return F; }, get open() { return open; }, get line() { return line; }, get prop() { return prop; }, get near() { return !!F && A.L?.id === AT.lv && (open || !!hand || far('me') < 3.9); }, test: { G, Q, ask, say, shake, receive, speak, free, cam, TOP, get hand() { return hand; }, get mind() { return mind; }, hush, put, rec, show },
  init(api, x, m) {
    A = api; X = x; M = m; Object.assign(E, { log: $('#hlog'), chips: $('#hchips'), say: $('#hsay'), note: $('#hnote'), free: $('#hfree') }); $('#hform').onsubmit = e => { e.preventDefault(); const t = E.say.value; E.say.value = ''; speak(t); if (A.coarse) E.say.blur(); }; for (const b of document.querySelectorAll('#hdo [data-h]')) b.onclick = () => go(b.dataset.h); E.free.onclick = () => free.set(!free.on);
    desk.extra.ceo = { s: 'พบคุณมาณพ (AI จำลอง)', w: 'พบ AI จำลองของคุณมาณพ หรือติดต่อผ่านเลขานุการ', f: () => { A.panels(null); host.visit(); } }; free.find(); log.init({ json: api.json, panels: api.panels, note: m.note, keep: m.keep, fest: () => fest.on }).then(() => { if (open) { log.tell(E.log); noteText(); } }); this.ready_ = true; for (const e of ['resize', 'scroll']) window.visualViewport?.addEventListener(e, lift); addEventListener('resize', lift); E.say.addEventListener('focus', () => { lift(); setTimeout(lift, 400); }); E.say.addEventListener('blur', () => setTimeout(lift, 60));
  },
  /** walks up to him, and opens the talk when one is there */
  visit() { const c = A.cam; if (A.L.id !== AT.lv) return; const p = at('me'), s = F && spot(FAR, p); if (!s) { const y = AT.yaw; A.go(AT.lv, AT.a + Math.cos(y) * 1.9, AT.b + Math.sin(y) * 1.9, y + Math.PI, 0, 'กำลังไปพบคุณมาณพ'); } else if (Math.hypot(s[0] - c.a, s[1] - c.b) < 9) { if (far('me') < 4.4) show(); else { walk(s); seen = true; } } else A.go(AT.lv, AT.a + Math.cos(AT.yaw) * 1.9, AT.b + Math.sin(AT.yaw) * 1.9, AT.yaw + Math.PI, 0, 'กำลังไปพบคุณมาณพ'); },
  step(dt) {
    if (!this.ready_ || !A.L) return; now += dt; list.length = 0; if (A.L.id !== AT.lv) { if (F && (line || Q.length || hand)) { letGo(); hush(); Q.length = 0; mind = take = null; } if (open) A.panels(null); const r = G.get('me'); if (r && !r.off) { r.off = true; r.gone = now; } frame(dt); return; }
    const d = Math.hypot(A.cam.a - AT.a, A.cam.b - AT.b); if (d > SEE) { frame(dt); return; } const o = figure() || fetchFigure(X); if (!o) return; if (!F) { F = new Figure(o); Object.assign(F, { a: AT.a, b: AT.b, yaw: AT.yaw, mood: 'calm' }); festWas = fest.on; desk.skip.add('ceo'); }
    F.z = A.floorAt(AT.lv, F.a, F.b); if ((tick -= dt) < 0) { tick = .2; if (!A.busy) { sense(); if (d < 6.5) log.tell(); } if (open && d > 4.9) A.panels(null); if (seen && d < 2.6) { seen = false; show(); } } talking(); clasping(dt); attend(dt); if (d < 26 || line || hand) { F.gaze(dt); F.pose(dt); } frame(dt);
  },
  hide() { list.length = 0; }, ready(D) { list.length = 0; if (F && A.L.id === AT.lv && D.ballIn(F.a - D.cam.a, F.z + 1 - D.cy, -(F.b - D.cam.b), 1.3)) list.push(F); else sight.seen = false; return list.length; },
  blobs(b) { if (list.length) b.push([F.a, F.b, F.z + .012, F.yaw, .30, .27, 0, .66]); }, under(D) { if (F && A.L.id === AT.lv && list.length && D.ballIn(F.a - D.cam.a, F.z + 1 - D.cy, -(F.b - D.cam.b), 1.3)) drawFigure(0, D, list); }, pass(mode, D) { if (!mode && list.length) sight.of(() => drawFigure(mode, D, list)); }, mesh(u) { if (!prop || !list.length) return; const w = M.inHand(F, prop.k); TH.draw(u, prop.k, w.a, w.b, w.z, w.yaw, 0, w.tip || 0, w.roll || 0); },
  posts: (a, b) => A?.L?.id === AT.lv && F ? Math.hypot(a - F.a, b - F.b) - .27 : 9,
  tags, opened, enter() { noteText(); },
  /** what somebody in the room says to him (2) or that he talks with Claude for himself (3) */
  heard(p, k, text, n) { if (!F || A.L.id !== AT.lv || M.hidden(p.id) || far(p.id) > 9) return; const r = rec(p.id); if (now - (r.last ?? -9) < .8) return; r.last = now; if (k === 3) { mind = { id: p.id, until: now + 12 }; F.nodW = .8; return; } M.bubble(p, text); ask(p.id, text, n); },
  /** the ordinary line of talk: he answers when he is named, or when there is nobody else to be meant */
  over(id, text) { if (!F || A.L.id !== AT.lv || far(id) > 4.6) return; const p = at(id), alone = !['me', ...M.shown().map(q => q.id)].some(q => { const o = q !== id && at(q); return o && Math.hypot(o[0] - p[0], o[1] - p[1]) < 12; }); if (alone || /มาณพ|ท่าน|ซีอีโอ|\bceo\b|\bai\b/i.test(text)) { const t = text.replace(/^@?คุณมาณพ\s*/, '') || text, a = ask(id, t); if (id === 'me') keepSet(t, a, 'typed'); } },
  /** a gesture somebody else makes to him */
  other(p, q, first) { if (!Array.isArray(q)) return; const n = Number.isFinite(q[0]) ? q[0] : 0, a = q[1]; if (first || n <= (p.hn || 0)) { p.hn = Math.max(p.hn || 0, n); return; } p.hn = n; if (a === 'wai') p.g.waiT = 1.8; if (!F || A.L.id !== AT.lv || far(p.id) > 6) return; if (a === 'wai') greetHands(p.id); else if (a === 'shake') shake(p.id); else if (a === 'gift' || a === 'rose' || a === 'thing') receive(p.id, a); },
  actions(L) { if (!F || open || hand || A.L.id !== AT.lv) return; const d = far('me'); if (d > 3.9 || A.los(A.cam.a, A.cam.b, F.a, F.b) < d - .65) return; const t = M.thing(); L.push(['host', 'คุยกับคุณมาณพ', 'talk']); if (t) L.push(['host', `ยื่น${t.name}ให้คุณมาณพ`, 'thing']); if (fest.on === 3) L.push(['host', 'มอบของขวัญให้คุณมาณพ', 'gift']); if (fest.on === 4) L.push(['host', 'ให้ดอกไม้คุณมาณพ', 'rose']); L.push(['host', 'จับมือ', 'shake'], ['host', 'ไหว้', 'wai']); },
  run(q) { if (!F) return; if (q === 'talk') show(); else if (q === 'shake') shake('me'); else if (q === 'wai') { M.Me.waiT = 1.8; M.tell('o', word('wai')); greetHands('me'); } else if (q === 'gift' || q === 'rose') { M.Me.play('take'); M.tell('o', word(q)); receive('me', q); } else if (q === 'thing') { const t = M.thing(); if (t) { M.Me.play('take'); M.tell('o', word('thing')); receive('me', '', t.id); } } },
  taps(hit) { if (!list.length) return 0; let m = 0; for (const h of [.5, 1.1, 1.6]) { const t = hit(F.a, F.b, F.z + h, .33); if (t && (!m || t < m)) m = t; } return m && A.los(A.cam.a, A.cam.b, F.a, F.b) > m - 1 ? m : 0; },
  tap() { const t = M.thing(); if (t && far('me') < 3.2) host.run('thing'); else host.visit(); return true; }
};

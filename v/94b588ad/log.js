// What visitors ask the AI figure of the CEO, kept so that its maker can see what people want to know and where an answer is missing.
// Every exchange is written down by itself, and the visitor is told so before the first word: at the top of the talk, beside the name, and on coming near.
// On the public web it goes to the database behind the page, where a file a month grows (logs/<month>/talk-<month>.csv); inside Claude into the store of that page.
// No names. Phone numbers, addresses, long figures and number plates are taken out on the visitor's own device; of a delicate subject only that there was one is kept.
import { mask, groupOf, csv, stats, QUIET } from './logrow.js';
import { srv, uuid } from './srv.js';
const $ = s => document.querySelector(s), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const KEY = 'scbpark.log', MOST = 120;

let A = null, place = null, told = false, code = '', n = 0, boss = false; const inWeb = () => !!window.claude?.web;
const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const fresh = () => { const a = new Uint32Array(5); crypto.getRandomValues(a); return [...a].map(v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join(''); }, minute = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

/* ---------- places to keep it ---------- */
const claude = { // the store of the page inside Claude: one paper for each visit
  db: null, uid: '', cur: null, ref: null, part: 0, dirty: false, busy: false,
  add(r) { if (!this.cur || this.cur.e.length >= MOST) { this.cur = { c: code, s: r.t, o: boss ? 1 : 0, e: [] }; this.ref = this.db.doc(`talk/${this.uid}/v/${code}-${++this.part}`); this.db.doc('talk/' + this.uid).set({ last: r.t }).catch(() => { }); } this.cur.e.push(r); this.dirty = true; this.save(); },
  async save() { if (this.busy) return; this.busy = true; for (let bad = 0; this.dirty && this.ref;) { this.dirty = false; try { await this.ref.set(JSON.parse(JSON.stringify(this.cur))); bad = 0; } catch (e) { if (e?.code !== 'unavailable' || ++bad > 2) { console.warn('log', e?.code); if (e?.code === 'invalid_argument') place = null; break; } this.dirty = true; await new Promise(r => setTimeout(r, 1500 * bad)); } } this.busy = false; },
  async all() { const L = []; for (const p of (await this.db.collection('talk').get()).docs) for (const v of (await this.db.collection(`talk/${p.id}/v`).get()).docs) L.push({ path: `talk/${p.id}/v/${v.id}`, ...v.data() }); return L; }
};
const web = { // the database: what could not be sent waits on this device
  busy: false, bad: 0,
  add(r) { const q = get(KEY + '.q') || []; q.push({ id: uuid(), ...r, t: Date.now() }); put(KEY + '.q', q.slice(-200)); this.send(); },
  async send(last) { if (this.busy && !last) return; this.busy = true; for (let q; (q = get(KEY + '.q')) && q.length;) { const L = q.slice(0, 20), I = new Set(L.map(r => r.id)); try { await srv.call('POST', '/talk', { rows: L }, null, last); this.bad = 0; put(KEY + '.q', (get(KEY + '.q') || []).filter(r => !I.has(r.id))); } catch (e) { if (e.status === 400 || e.status === 413) { put(KEY + '.q', null); break; } setTimeout(() => this.send(), Math.min(300e3, 15e3 * 2 ** this.bad++)); break; } if (last) break; } this.busy = false; }
};

/* ---------- the page of the owner ---------- */
const day = t => { const d = new Date(t); return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' + t.slice(11, 16); };
const view = {
  own: true, docs: null,
  async open() { A.panels('talklog'); const B = $('#talklog .txt'); B.replaceChildren(el('p', '', 'กำลังอ่านบันทึก')); let slow = setTimeout(() => B.replaceChildren(el('p', '', 'ยังอ่านบันทึกไม่ได้ ลองปิดแล้วเปิดใหม่')), 12e3); try { this.docs = await claude.all(); clearTimeout(slow); this.paint(); } catch (e) { clearTimeout(slow); B.replaceChildren(el('p', '', 'อ่านบันทึกไม่ได้ ลองใหม่อีกครั้ง')); console.warn('log', e?.code || e); } },
  rows() { return this.docs.filter(d => this.own || !d.o).flatMap(d => d.e || []).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.n - b.n); },
  paint() {
    const B = $('#talklog .txt'), L = this.rows(), s = stats(L), O = [], tile = (v, t) => { const d = el('div'); d.append(el('b', '', String(v)), el('span', '', t)); return d; }; const mine = this.docs.some(d => d.o), btn = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => f(b); return b; };
    O.push(el('p', 'src', 'เห็นเฉพาะเจ้าของหน้านี้')); if (!L.length) O.push(el('p', '', mine && !this.own ? 'ตอนนี้มีแต่บทสนทนาของคุณเอง' : 'ยังไม่มีบทสนทนา')); else {
      const T = el('div', 'tiles'); T.append(tile(s.n, 'คำถาม'), tile(s.visits, 'ครั้งที่เข้ามาคุย'), tile(s.ok + '%', 'มีคำตอบให้'), tile(s.none.length, 'ยังไม่มีคำตอบ')); O.push(T, el('h3', '', 'ถามเรื่องอะไรมากที่สุด')); const M = Math.max(...s.groups.map(g => g[1]), 1), U = el('ul', 'bars'); for (const [t, v] of s.groups) { const li = el('li'), i = el('i'); i.style.width = Math.max(2, v / M * 100) + '%'; const r = el('div'); r.append(i, el('b', '', String(v))); li.append(el('span', '', t), r); U.append(li); } O.push(U);
      O.push(el('h3', '', 'คำถามที่ยังไม่มีคำตอบ')); if (s.none.length) { const o = el('ul', 'qs'); for (const r of s.none.slice(-12).reverse()) { const li = el('li', '', r.q || '(ไม่เก็บข้อความ)'); li.append(el('small', '', day(r.t))); o.append(li); } O.push(o); } else O.push(el('p', '', 'ไม่มี ตอบได้ทุกคำถาม'));
      const D = el('details'), o = el('ul', 'qs'); D.append(el('summary', '', 'บทสนทนาล่าสุด')); for (const r of L.slice(-40).reverse()) { const li = el('li', '', r.q || `(${groupOf(r.k)} ไม่เก็บข้อความ)`); if (r.a) li.append(el('span', '', r.a)); li.append(el('small', '', `${day(r.t)} · ${r.v} · ${groupOf(r.k)}`)); o.append(li); } D.append(o); O.push(D);
      O.push(btn('ดาวน์โหลดเป็น CSV', async b => { try { await A.keep('SCB-Park-talk-log.csv', new Blob([csv(L)], { type: 'text/csv' })); b.textContent = 'ได้ไฟล์แล้ว'; } catch (e) { b.textContent = e?.code === 'declined' ? 'ดาวน์โหลดเป็น CSV' : 'บันทึกไฟล์จากมุมมองนี้ไม่ได้'; } }, 'go wide'));
    }
    if (mine) O.push(btn(this.own ? 'ไม่นับบทสนทนาของฉันเอง' : 'นับบทสนทนาของฉันด้วย', () => { this.own = !this.own; this.paint(); }, 'wide')); if (this.docs.length) { let sure = 0; O.push(btn('ลบบันทึกทั้งหมด', async b => { if (!sure) { sure = 1; b.textContent = 'แตะอีกครั้งเพื่อลบทั้งหมด กู้คืนไม่ได้'; return; } b.disabled = true; b.textContent = 'กำลังลบ'; try { claude.cur = claude.ref = null; const U = new Set(); for (const d of this.docs) { await claude.db.doc(d.path).delete(); U.add(d.path.split('/').slice(0, 2).join('/')); } for (const u of U) await claude.db.doc(u).delete(); } catch (e) { console.warn('log', e?.code); } this.open2(); }, 'wide quit')); } B.replaceChildren(...O); $('#talklog').scrollTop = 0;
  },
  async open2() { this.docs = await claude.all().catch(() => []); this.paint(); }
};

/* ---------- telling, and keeping ---------- */
const SAY = 'ระบบบันทึกคำถามและคำตอบทุกครั้งไว้ให้ผู้จัดทำวิเคราะห์', who = () => place === web ? 'ไม่เก็บชื่อ' : 'ผูกกับบัญชี Claude ของคุณ';
export const log = {
  get on() { return !!place; }, get place() { return place; }, view, claude, web, test: { get code() { return code; }, get told() { return told; } },
  async init(api) { // api: { json, note, panels, keep, fest }
    A = api; code = fresh(); $('#hlogb').onclick = () => view.open();
    try {
      if (inWeb()) { await srv.init(A.json); if (srv.on) { place = web; web.send(); addEventListener('pagehide', () => { if (get(KEY + '.q')?.length) web.send(true); }); addEventListener('online', () => web.send()); } }
      else if (window.claude?.use) { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (db && user) { boss = (await user.isOwner?.()) ?? false; const may = boss || await user.can?.('data.write') === true, id = may ? await user.id() : null; if (id) { claude.db = db; claude.uid = id; place = claude; } if (boss) $('#hlogb').hidden = false; } }
    } catch (e) { console.warn('log', e?.code || e?.message); } $('#hrec').hidden = !place; if (place) $('#hkeep').textContent = place === web ? 'คำถามและคำตอบทุกครั้งถูกบันทึกไว้ในฐานข้อมูลของผู้จัดทำที่สิงคโปร์เพื่อวิเคราะห์ ไม่เก็บชื่อ เบอร์โทร อีเมล และเลขยาวๆ ถูกตัดออกก่อนส่ง เรื่องอ่อนไหวหรือเรื่องส่วนตัวเก็บแค่ว่ามีคนถาม ไม่เก็บข้อความ อยากให้ลบ แจ้งรหัสใต้ช่องคุยกับผู้จัดทำ' : 'คำถามและคำตอบถูกบันทึกไว้วิเคราะห์ โดยผูกกับบัญชี Claude ของคุณ เจ้าของหน้านี้อ่านได้ เบอร์โทร อีเมล และเลขยาวๆ ถูกตัดออกก่อน';
  },
  /** says that it is written down: in the talk when it opens, or as a note for whoever comes near */
  tell(box) { if (!place || (told && !box)) return; if (!box) { told = true; A.note(`คุยกับคุณมาณพ (AI จำลอง) ได้เลย ${SAY} ${who()}`); return; } if (box.querySelector('.rec')) return; told = true; box.prepend(el('p', 'rec', `${SAY} ${who()} ตัดเบอร์โทร อีเมล และเลขยาวๆ ออกก่อน ไม่ควรพิมพ์ข้อมูลลับ`)); },
  /** x: { q, a, k topic, h set|claude|none, c typed|chip, m mood, names } */
  add(x) { if (!place || !told) return; const quiet = QUIET.has(x.k); place.add({ t: minute(new Date()), v: code, n: ++n, w: inWeb() ? 'web' : 'claude', k: quiet ? 'quiet' : x.k || '', h: x.h, c: x.c, m: quiet ? '' : x.m || '', f: A.fest() || 0, q: quiet ? '' : mask(x.q, x.names).slice(0, 200), a: quiet ? '' : mask(x.a, x.names).slice(0, 320) }); },
  /** the line under the talk */
  line(p) { if (place) p.append(` · บันทึกคำถามและคำตอบทุกครั้งไว้ให้ผู้จัดทำวิเคราะห์ ${who()} รหัส ${code}`); }
};

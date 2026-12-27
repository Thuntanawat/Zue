// What visitors ask the AI figure of the CEO, kept so that its maker can see what people want to know and where an answer is missing.
// Nothing is kept before a visitor has said yes, and only where there is a place for it: in the page inside Claude its own store (read by the owner alone),
// on the public web a form or address of the maker's (data/log.json; without one nobody is asked and nothing is kept).
// No names. Phone numbers, addresses, long figures and number plates are taken out on the visitor's own device; of a delicate subject only that there was one is kept.
const $ = s => document.querySelector(s), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const KEY = 'scbpark.log', DAYS = 90, MOST = 120, FEST = ['', 'สงกรานต์', 'คริสต์มาส', 'ปีใหม่', 'วาเลนไทน์'], HOW = { set: 'ชุดคำตอบ', claude: 'Claude ตอบ', none: 'ยังไม่มีคำตอบ' };
const G = [
  ['สินเชื่อและเงินไชโย', 'loanq rate docs apply branch bank rival chaiyo debt callno scam borrow biz money'],
  ['AutoX และผู้บริหาร', 'about value ceo bio opinion figures invest economy customer risk song others real maker who can sign'],
  ['ติดต่อทีมหรือขอพบ', 'contact team meet phone message it secret leave tour'],
  ['งานและอาชีพ', 'job interview youth lead team2 sub boss grow quit pay newbie kpi task meeting present time decide fail tired success book replace dream goal advice'],
  ['เสนอไอเดีย', 'pitch pitchstop'], ['ข้อมูล AI และบทเรียน', 'data ai learn'], ['สถานที่ใน SCB Park', 'floors where toilet food'],
  ['ไม่พอใจหรือร้องเรียน', 'complain angry dumb scold'], ['เรื่องอ่อนไหว', 'quiet crisis listen grief ill heart politics royal faith private rude fraud lonely drive'], ['ยังไม่มีคำตอบ', 'none en0']
], CHAT = 'ทักทาย อวยพร คุยเล่น', QUIET = new Set('crisis listen grief ill heart politics royal faith private rude fraud lonely drive tired boss sub scold'.split(' '));
export const groupOf = k => G.find(g => g[1].split(' ').includes(k))?.[0] || CHAT;

/** takes out what could point to a person. names: what the visitor has told the figure about himself */
export function mask(t, names = []) {
  t = String(t || '').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0xe50); for (const n of names) if (n && [...n].length > 1) t = t.split(n).join('[ชื่อ]');
  t = t.replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[ลิงก์]').replace(/[^\s@,;:]+@[^\s@]+\.[a-z]{2,}/gi, '[อีเมล]').replace(/(ไลน์\s*(?:id|ไอดี)?\s*[:=]?\s*|\bline\s*(?:id|ไอดี)\s*[:=]?\s*|(?:ไอจี|เฟส(?:บุ๊ก|บุ๊ค)?|\big|\bfacebook|\bfb)\s*[:=]\s*)@?[a-z0-9._-]{4,}/gi, '$1[ไอดี]').replace(/(^|\s)@[a-z0-9._]{3,}/gi, '$1[ไอดี]')
    .replace(/((?:ผม|ดิฉัน|ฉัน|หนู|เรา|กระผม|พี่|น้อง)\s*ชื่อ(?:เล่น|จริง)?(?:ว่า)?\s*|นามสกุล\s*|my name is\s+)(?!อะไร|\[)[^\s,.!?]{1,40}/gi, '$1[ชื่อ]').replace(/(?:นางสาว|น\.ส\.|นาย(?!ก|จ้าง|หน้า|ทุน|แบบ|อำเภอ|ทะเบียน|แพทย์|พล|สถานี|ตำรวจ|ทหาร)|นาง(?!ฟ้า|เอก|แบบ))\s?[\u0e01-\u0e4e]{2,20}\s+[\u0e01-\u0e4e]{2,25}/g, '[ชื่อ]')
    .replace(/บ้านเลขที่\s*\S+/g, 'บ้านเลขที่ [ที่อยู่]').replace(/(ทะเบียน(?:รถ)?\s*[:=]?\s*)\d?\s?[ก-ฮ]{1,3}\s?-?\s?\d{1,4}/g, '$1[เลขทะเบียน]').replace(/(^|\D)\d[ก-ฮ]{2}[\s-]?\d{1,4}(?!\d)/g, '$1[เลขทะเบียน]')
    .replace(/\+?\d(?:[\s.\-()/]?\d){6,}/g, (m, at, s) => { const d = m.replace(/\D/g, ''); return /^\d{1,2}[.:]\d\d\s?-\s?\d{1,2}[.:]\d\d$/.test(m) ? m : /^\s*(บาท|ล้าน|แสน|หมื่น|พัน)/.test(s.slice(at + m.length)) && /^\d+$/.test(m) ? m : /^(0\d{8,9}|66\d{8,9})$/.test(d) ? '[เบอร์โทร]' : d.length === 13 ? '[เลขบัตร]' : '[ตัวเลข]'; }); return t.replace(/\s+/g, ' ').trim();
}

let A = null, place = null, state = 0, code = '', n = 0, boss = false, onNote = () => { }; const web = () => !!window.claude?.web;
const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const fresh = () => { const a = new Uint32Array(5); crypto.getRandomValues(a); return [...a].map(v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join(''); }, minute = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

/* ---------- places to keep it ---------- */
const claude = { // the store of the page inside Claude: one paper for each visit
  at: 'โดยผูกกับบัญชี Claude ของคุณ เจ้าของหน้านี้อ่านได้', db: null, uid: '', cur: null, ref: null, part: 0, dirty: false, busy: false,
  add(r) { if (!this.cur || this.cur.e.length >= MOST) { this.cur = { c: code, s: r.t, o: boss ? 1 : 0, e: [] }; this.ref = this.db.doc(`talk/${this.uid}/v/${code}-${++this.part}`); this.db.doc('talk/' + this.uid).set({ last: r.t }).catch(() => { }); } this.cur.e.push(r); this.dirty = true; this.save(); },
  async save() { if (this.busy) return; this.busy = true; for (let bad = 0; this.dirty && this.ref;) { this.dirty = false; try { await this.ref.set(JSON.parse(JSON.stringify(this.cur))); bad = 0; } catch (e) { if (e?.code !== 'unavailable' || ++bad > 2) { console.warn('log', e?.code); if (e?.code === 'invalid_argument') place = null; break; } this.dirty = true; await new Promise(r => setTimeout(r, 1500 * bad)); } } this.busy = false; },
  async wipe() { const N = this.part; this.cur = this.ref = null; this.dirty = false; while (this.busy) await new Promise(r => setTimeout(r, 60)); for (let i = 1; i <= N; i++) await this.db.doc(`talk/${this.uid}/v/${code}-${i}`).delete(); return true; },
  async all() { const L = []; for (const p of (await this.db.collection('talk').get()).docs) for (const v of (await this.db.collection(`talk/${p.id}/v`).get()).docs) L.push({ path: `talk/${p.id}/v/${v.id}`, ...v.data() }); return L; }
};
const form = { // a form of the maker's: every exchange is one answer. What could not be sent waits on this device
  at: '', busy: false,
  add(r) { const q = get(KEY + '.q') || []; q.push(r); put(KEY + '.q', q.slice(-40)); this.send(); },
  async send() { if (this.busy || state !== 1) return; this.busy = true; for (let q; (q = get(KEY + '.q')) && q.length;) { try { await this.one(q[0]); put(KEY + '.q', (get(KEY + '.q') || []).slice(1)); } catch { setTimeout(() => this.send(), 45e3); break; } } this.busy = false; },
  one(r) { const f = row(r), E = [].concat(this.e || []), o = { method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }; if (this.k !== 'form') return fetch(this.u, { ...o, body: JSON.stringify(r) }); const b = new URLSearchParams(); if (E.length > 1) E.forEach((e, i) => b.set(e, f[i] ?? '')); else b.set(E[0], f.map(v => String(v).replace(/\s*\|\s*/g, ' / ')).join(' | ')); return fetch(this.u, { ...o, body: b }); },
  async wipe() { put(KEY + '.q', null); return false; }
};

/* ---------- one line of the log ---------- */
export const HEAD = ['เวลา', 'รหัสการเข้าชม', 'ลำดับ', 'หน้า', 'กลุ่มหัวข้อ', 'หัวข้อ', 'วิธีตอบ', 'ที่มาของคำถาม', 'คำถาม', 'คำตอบ', 'น้ำเสียง', 'เทศกาล'];
export const row = r => [r.t.replace('T', ' '), r.v, r.n, r.w === 'web' ? 'เว็บสาธารณะ' : 'หน้าใน Claude', groupOf(r.k), r.k, HOW[r.h] || r.h, r.c === 'chip' ? 'ปุ่มแนะนำ' : 'พิมพ์เอง', r.q, r.a, r.m, FEST[r.f] || 'ไม่มี'];
export function csv(L) { const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }; return '\ufeff' + [HEAD, ...L.map(row)].map(r => r.map(q).join(',')).join('\r\n'); }
export function stats(L) {
  const g = new Map(); for (const r of L) if (r.h !== 'none') { const k = groupOf(r.k); g.set(k, (g.get(k) || 0) + 1); } const none = L.filter(r => r.h === 'none');
  return { n: L.length, visits: new Set(L.map(r => r.v)).size, none, ok: L.length ? Math.round((L.length - none.length) / L.length * 100) : 0, groups: [...g].sort((a, b) => b[1] - a[1]) };
}

/* ---------- the page of the owner ---------- */
const day = t => { const d = new Date(t); return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' + t.slice(11, 16); };
const view = {
  own: true, docs: null,
  async open() { A.panels('talklog'); const B = $('#talklog .txt'); B.replaceChildren(el('p', '', 'กำลังอ่านบันทึก')); let slow = setTimeout(() => B.replaceChildren(el('p', '', 'ยังอ่านบันทึกไม่ได้ ลองปิดแล้วเปิดใหม่')), 12e3); try { this.docs = await claude.all(); clearTimeout(slow); this.paint(); } catch (e) { clearTimeout(slow); B.replaceChildren(el('p', '', 'อ่านบันทึกไม่ได้ ลองใหม่อีกครั้ง')); console.warn('log', e?.code || e); } },
  rows() { return this.docs.filter(d => this.own || !d.o).flatMap(d => d.e || []).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.n - b.n); },
  paint() {
    const B = $('#talklog .txt'), L = this.rows(), s = stats(L), O = [], tile = (v, t) => { const d = el('div'); d.append(el('b', '', String(v)), el('span', '', t)); return d; }; const mine = this.docs.some(d => d.o), btn = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => f(b); return b; };
    O.push(el('p', 'src', `เห็นเฉพาะเจ้าของหน้านี้ เก็บไว้ ${DAYS} วัน`)); if (!L.length) O.push(el('p', '', mine && !this.own ? 'ตอนนี้มีแต่บทสนทนาของคุณเอง' : 'ยังไม่มีบทสนทนาที่ผู้มาเยือนยอมให้เก็บ')); else {
      const T = el('div', 'tiles'); T.append(tile(s.n, 'คำถาม'), tile(s.visits, 'ครั้งที่เข้ามาคุย'), tile(s.ok + '%', 'มีคำตอบให้'), tile(s.none.length, 'ยังไม่มีคำตอบ')); O.push(T, el('h3', '', 'ถามเรื่องอะไรมากที่สุด')); const M = Math.max(...s.groups.map(g => g[1]), 1), U = el('ul', 'bars'); for (const [t, v] of s.groups) { const li = el('li'), i = el('i'); i.style.width = Math.max(2, v / M * 100) + '%'; const r = el('div'); r.append(i, el('b', '', String(v))); li.append(el('span', '', t), r); U.append(li); } O.push(U);
      O.push(el('h3', '', 'คำถามที่ยังไม่มีคำตอบ')); if (s.none.length) { const o = el('ul', 'qs'); for (const r of s.none.slice(-12).reverse()) { const li = el('li', '', r.q || '(ไม่เก็บข้อความ)'); li.append(el('small', '', day(r.t))); o.append(li); } O.push(o); } else O.push(el('p', '', 'ไม่มี ตอบได้ทุกคำถาม'));
      const D = el('details'), o = el('ul', 'qs'); D.append(el('summary', '', 'บทสนทนาล่าสุด')); for (const r of L.slice(-40).reverse()) { const li = el('li', '', r.q || `(${groupOf(r.k)} ไม่เก็บข้อความ)`); if (r.a) li.append(el('span', '', r.a)); li.append(el('small', '', `${day(r.t)} · ${r.v} · ${groupOf(r.k)}`)); o.append(li); } D.append(o); O.push(D);
      O.push(btn('ดาวน์โหลดเป็น CSV', async b => { try { await A.keep('SCB-Park-talk-log.csv', new Blob([csv(L)], { type: 'text/csv' })); b.textContent = 'ได้ไฟล์แล้ว'; } catch (e) { b.textContent = e?.code === 'declined' ? 'ดาวน์โหลดเป็น CSV' : 'บันทึกไฟล์จากมุมมองนี้ไม่ได้'; } }, 'go wide'));
    }
    if (mine) O.push(btn(this.own ? 'ไม่นับบทสนทนาของฉันเอง' : 'นับบทสนทนาของฉันด้วย', () => { this.own = !this.own; this.paint(); }, 'wide')); if (this.docs.length) { let sure = 0; O.push(btn('ลบบันทึกทั้งหมด', async b => { if (!sure) { sure = 1; b.textContent = 'แตะอีกครั้งเพื่อลบทั้งหมด กู้คืนไม่ได้'; return; } b.disabled = true; b.textContent = 'กำลังลบ'; try { claude.cur = claude.ref = null; const U = new Set(); for (const d of this.docs) { await claude.db.doc(d.path).delete(); U.add(d.path.split('/').slice(0, 2).join('/')); } for (const u of U) await claude.db.doc(u).delete(); } catch (e) { console.warn('log', e?.code); } this.open2(); }, 'wide quit')); } B.replaceChildren(...O); $('#talklog').scrollTop = 0;
  },
  async open2() { this.docs = await claude.all().catch(() => []); this.paint(); }
};

/* ---------- asking first ---------- */
const E = {}; let asked = false, last = '';
function card() { const on = !!place && !state && asked; E.box.hidden = !on; $('#host').classList.toggle('asking', on); if (on) E.text.textContent = `เก็บคำถาม คำตอบ และเวลา ไม่เกิน ${DAYS} วัน ${place.at} ${place === claude ? '' : 'ไม่เก็บชื่อ '}ตัดเบอร์โทร อีเมล และเลขยาวๆ ออกก่อน ไม่ให้เก็บก็คุยได้เหมือนเดิม`; }
function set(v) { state = v; last = ''; put(KEY, { ok: v }); card(); onNote(); }
async function stop() { const p = place, c = code, m = n; set(-1); if (!m) return; const gone = await p.wipe().catch(() => false); code = fresh(); n = 0; claude.part = 0; last = gone ? 'หยุดเก็บแล้ว และลบของครั้งนี้ให้แล้ว' : `หยุดเก็บแล้ว ถ้าอยากให้ลบของครั้งนี้ แจ้งรหัส ${c} กับ${p.to || 'ผู้จัดทำแบบจำลอง'}`; onNote(); }

export const log = {
  get on() { return !!place && state === 1; }, get place() { return place; }, view, claude, form, test: { set, stop, get state() { return state; }, get code() { return code; } },
  async init(api, note) { // api: { json, note, panels, keep, fest }
    A = api; onNote = note; code = fresh(); state = [1, -1].includes(get(KEY)?.ok) ? get(KEY).ok : 0; Object.assign(E, { box: $('#hask'), text: $('#hask p') }); const [y, no] = E.box.querySelectorAll('button'); y.onclick = () => set(1); no.onclick = () => set(-1); $('#hlogb').onclick = () => view.open();
    try {
      if (web()) { const c = (await A.json('data/log.json'))?.web; if (c?.u && /^(https:\/\/|http:\/\/127\.0\.0\.1[:/])/.test(c.u)) { Object.assign(form, c, { at: c.at || '' }); place = form; form.send(); } }
      else if (window.claude?.use) { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (db && user) { boss = (await user.isOwner?.()) ?? false; const may = boss || await user.can?.('data.write') === true, id = may ? await user.id() : null; if (id) { claude.db = db; claude.uid = id; place = claude; } if (boss) { $('#hlogb').hidden = false; this.purge().catch(() => { }); } } }
    } catch (e) { console.warn('log', e?.code || e?.message); } if (place) $('#hkeep').textContent = `จะเก็บไว้วิเคราะห์เมื่อคุณกดยอมเท่านั้น ไม่เกิน ${DAYS} วัน ตัดเบอร์โทร อีเมล และเลขยาวๆ ออกก่อน เลิกเก็บได้ที่ใต้ช่องคุย`; card(); onNote();
  },
  /** what is older than the promise goes, whenever the owner looks in */
  async purge() { const old = minute(new Date(Date.now() - DAYS * 864e5)); for (const d of await claude.all()) if (d.s < old) await claude.db.doc(d.path).delete(); },
  opened() { asked = true; card(); },
  /** x: { q, a, k topic, h set|claude|none, c typed|chip, m mood, names } */
  add(x) { if (!this.on) return; const quiet = QUIET.has(x.k); place.add({ t: minute(new Date()), v: code, n: ++n, w: web() ? 'web' : 'claude', k: quiet ? 'quiet' : x.k || '', h: x.h, c: x.c, m: quiet ? '' : x.m || '', f: A.fest() || 0, q: quiet ? '' : mask(x.q, x.names).slice(0, 200), a: quiet ? '' : mask(x.a, x.names).slice(0, 320) }); if (n === 1) onNote(); },
  /** the line under the talk: is it kept, and the way to change that */
  line(p) { if (!place || !state) return; const b = el('button', '', state === 1 ? 'หยุดเก็บ' : 'ให้เก็บได้'); b.type = 'button'; b.onclick = () => state === 1 ? stop() : set(1); p.append(state === 1 ? ` · กำลังเก็บคำถามไว้วิเคราะห์ รหัส ${code} ` : ` · ${last || 'ไม่ได้เก็บคำถามของคุณ'} `, b); }
};

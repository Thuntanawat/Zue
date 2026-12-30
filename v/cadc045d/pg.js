// What the three small pages share (logs, admin, profile): the way to the database, the login, dates, little builders. Everything others wrote is put in as plain text.
export const $ = s => document.querySelector(s);
export const el = (t, c = '', ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.flat().filter(v => v !== null && v !== undefined && v !== false)); return e; }, div = (c, ...k) => el('div', c, ...k), p = (c, ...k) => el('p', c, ...k);
export const btn = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => f(b); return b; }, link = (h, t, c = '') => { const a = el('a', c, t); a.href = h; return a; };
export const num = v => Math.round(v).toLocaleString('en-US'), one = v => (Math.round(v * 10) / 10).toLocaleString('en-US');
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], MONTH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const at = t => new Date(t + 7 * 36e5); // Thai time wherever the page is read
/** without the year while it is this year */
export const short = t => { const d = day(t); return t && at(t).getUTCFullYear() === at(Date.now()).getUTCFullYear() ? d.slice(0, -5) : d; };
export const day = t => { if (!t) return ''; const d = at(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear() + 543}`; }, clock = t => t ? at(t).toISOString().slice(11, 16) : '', when = t => t ? `${short(t)} ${clock(t)}` : '';
export const monthName = m => `${MONTH[+m.slice(5) - 1]} ${+m.slice(0, 4) + 543}`, size = b => b < 1024 ? b + ' B' : b < 1048576 ? one(b / 1024) + ' KB' : one(b / 1048576) + ' MB', mins = s => s < 60 ? `${Math.round(s)} วินาที` : `${one(s / 60)} นาที`;
export const pretty = c => ('AX-' + c.slice(0, 5) + '-' + c.slice(5, 10) + '-' + c.slice(10)).toUpperCase(), plain = s => String(s || '').toLowerCase().replace(/^.*#(v|me)-/, '').replace(/^ax-?/, '').replace(/[il]/g, '1').replace(/o/g, '0').replace(/[^0-9a-hjkmnp-tv-z]/g, '');

const KEY = 'scbpark.desk', WORDS = {
  offline: 'ต่อระบบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง', wrong_password: 'รหัสผ่านไม่ถูกต้อง', wrong_code: 'รหัสเจ้าหน้าที่ไม่ถูกต้อง หรือถูกยกเลิกแล้ว', not_set_up: 'ยังไม่ได้ตั้งรหัสผ่านผู้ดูแล เปิดลิงก์ตั้งรหัสที่ได้รับก่อน', old_code: 'ลิงก์ตั้งรหัสนี้ใช้ไปแล้วหรือหมดอายุ ขอลิงก์ใหม่จากผู้จัดทำ', weak_password: 'รหัสผ่านต้องยาวอย่างน้อย 10 ตัวอักษร และไม่ใช่ตัวซ้ำๆ',
  slow_down: 'ลองหลายครั้งเกินไป รอสัก 15 นาทีแล้วลองใหม่', log_in: 'หมดเวลาเข้าใช้ เข้าสู่ระบบอีกครั้ง', owner_only: 'ส่วนนี้เปิดได้เฉพาะผู้ดูแล', no_voucher: 'ไม่พบ voucher รหัสนี้', no_learner: 'ไม่พบผู้เรียนคนนี้', no_visit: 'รหัสไม่ถูกต้อง'
};
export const word = e => WORDS[e?.code] || 'ระบบขัดข้อง ลองอีกครั้ง';
let U = ''; export const ready = fetch('../data/srv.json', { cache: 'no-cache' }).then(r => r.json()).then(c => { U = c.u; });
export const pass = { get() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.until > Date.now() ? s : null; } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { } } };
/** asks the database. head: other headers than the login; raw: the answer as a file */
export async function call(m, path, body, head, raw) {
  await ready.catch(() => { }); const c = new AbortController(), t = setTimeout(() => c.abort(), 30000), k = pass.get(); let r, j = null;
  try { r = await fetch(U + path, { method: m, headers: head || (k ? { 'x-twin-in': k.token } : undefined), body: body === undefined ? undefined : JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: c.signal }); if (r.ok && raw) return await r.blob(); j = await r.json(); } catch { throw Object.assign(Error('offline'), { code: 'offline' }); } finally { clearTimeout(t); }
  if (!r.ok) { if (j?.error === 'log_in') pass.set(null); throw Object.assign(Error(j?.error), { code: j?.error, status: r.status }); } return j;
}
/** a file from the database onto this device */
export async function save(path, name, b) { const t = b?.textContent; if (b) { b.disabled = true; b.textContent = 'กำลังโหลด'; } try { const f = await call('GET', path, undefined, undefined, true), a = link(URL.createObjectURL(new Blob([f], { type: 'text/csv' })), name); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); if (b) b.textContent = 'ได้ไฟล์แล้ว'; setTimeout(() => { if (b) b.textContent = t; }, 2500); } catch (e) { if (b) b.textContent = t; toast(word(e), 'bad'); if (e.code === 'log_in') location.reload(); } finally { if (b) b.disabled = false; } }
let T = 0; export function toast(t, c = '') { let e = $('#toast'); if (!e) { e = div('say'); e.id = 'toast'; e.setAttribute('role', 'status'); Object.assign(e.style, { position: 'fixed', left: '16px', right: '16px', bottom: 'calc(16px + env(safe-area-inset-bottom))', maxWidth: '460px', margin: '0 auto', zIndex: 50, boxShadow: '0 8px 30px rgba(0,0,0,.25)' }); } (document.querySelector('dialog[open]') || document.body).append(e); e.className = 'say ' + c; e.textContent = t; e.hidden = false; clearTimeout(T); T = setTimeout(() => { e.hidden = true; }, 4500); }
/** a second tap says yes */
export const sure = (b, t, f) => { if (!b.sure) { const was = b.textContent; b.sure = 1; b.textContent = t; setTimeout(() => { if (b.isConnected && b.sure) { b.sure = 0; b.textContent = was; } }, 6000); return; } b.sure = 0; f(b); };
export function sheet(title, ...k) { const d = $('#sheet'); const h = el('h2', '', title), x = btn('ปิด', () => d.close()); d.replaceChildren(div('', div('head', h, x), ...k.flat().filter(Boolean))); if (!d.open) d.showModal(); d.scrollTop = 0; d.onclick = e => { if (e.target === d) d.close(); }; return d; }

/* ---------- the way in ---------- */
const field = (type, label, auto, id) => { const i = el('input'); i.type = type; i.autocomplete = auto; i.id = id; i.required = true; const l = el('label', '', label); l.htmlFor = id; return [l, i]; };
const eye = L => { const b = btn('แสดงรหัส', () => { const on = L[0].type === 'password'; for (const i of L) i.type = on ? 'text' : 'password'; b.textContent = on ? 'ซ่อนรหัส' : 'แสดงรหัส'; }, 'quiet'); return b; };
const user = () => { const i = el('input', 'sr'); i.type = 'text'; i.name = 'username'; i.autocomplete = 'username'; i.value = 'ผู้ดูแล SCB Park จำลอง'; i.tabIndex = -1; i.readOnly = true; i.setAttribute('aria-hidden', 'true'); return i; };
function form(box, title, lead, parts, go, act, ...more) { const say = p('say bad'), f = el('form', 'card', el('h2', '', title), lead && p('', lead), user(), ...parts, say, el('button', 'go wide', go), ...more); say.hidden = true; say.setAttribute('role', 'alert'); f.querySelector('h2').style.marginTop = '4px'; f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button.go'); b.disabled = true; say.hidden = true; try { await act(); } catch (x) { say.textContent = x.say || word(x); say.hidden = false; b.disabled = false; } }; box.replaceChildren(f); setTimeout(() => f.querySelector('input:not(.sr)')?.focus(), 50); }
/** shows the login until somebody with the right role is in; then open(who) */
export async function enter(box, role, open) {
  const s = location.hash.match(/^#setup[-=]([0-9a-z-]{8,60})$/i); if (s) { setup(box, s[1], open); return; } const k = pass.get(); if (k && (role !== 'owner' || k.role === 'owner')) { open(k); return; } login(box, role, open);
}
function login(box, role, open, hr) {
  const done = async (b, k) => { const r = await call('POST', '/in', b, {}); if (role === 'owner' && r.role !== 'owner') throw Object.assign(Error(), { say: 'รหัสนี้เป็นของเจ้าหน้าที่ HR ใช้ได้ที่หน้าตรวจ voucher' }); pass.set(r); open(r); };
  if (hr) { const [l, i] = field('text', 'รหัสเจ้าหน้าที่', 'off', 'code'); i.placeholder = 'XXXX-XXXX-XXXX-XXXX'; i.autocapitalize = 'characters'; form(box, 'เจ้าหน้าที่ HR', 'ใช้รหัสที่ผู้ดูแลให้ไว้ เพื่อตรวจและบันทึกการมอบ voucher', [l, i], 'เข้าใช้', () => done({ code: i.value }), btn('เข้าในฐานะผู้ดูแล', () => login(box, role, open), 'quiet')); return; }
  const [l, i] = field('password', 'รหัสผ่านผู้ดูแล', 'current-password', 'pw'); form(box, 'เข้าสู่ระบบผู้ดูแล', '', [l, i, eye([i])], 'เข้าสู่ระบบ', () => done({ password: i.value }), role === 'owner' ? null : btn('เข้าด้วยรหัสเจ้าหน้าที่ HR', () => login(box, role, open, true), 'quiet'));
}
function setup(box, code, open) {
  const [l1, a] = field('password', 'รหัสผ่านใหม่', 'new-password', 'pw1'), [l2, b] = field('password', 'พิมพ์รหัสผ่านใหม่อีกครั้ง', 'new-password', 'pw2'); a.minLength = b.minLength = 10;
  form(box, 'ตั้งรหัสผ่านผู้ดูแล', 'ลิงก์นี้ใช้ได้ครั้งเดียว ตั้งรหัสที่คุณจำได้ อย่างน้อย 10 ตัวอักษร ระบบเก็บเฉพาะรหัสที่เข้ารหัสแล้ว ไม่มีใครอ่านกลับได้', [l1, a, l2, b, eye([a, b])], 'ตั้งรหัสและเข้าใช้', async () => { if (a.value !== b.value) throw Object.assign(Error(), { say: 'รหัสผ่านสองช่องไม่ตรงกัน' }); const r = await call('POST', '/in/setup', { code, password: a.value }, {}); history.replaceState(null, '', location.pathname); pass.set(r); open(r); });
}
export const leave = async () => { try { await call('POST', '/in/out', {}); } catch { } pass.set(null); location.reload(); };

/* ---------- the attendance strip ---------- */
/** one cell a lesson. got(i) gives 0 not begun, 1 tried, 2 passed, 3 passed without a slip */
export function strip(Q, got) { const s = div('strip'); let n = 0; for (const t of Q.tracks) { const g = el('span'); for (const l of Q.lessons.filter(l => l.k === t.i)) { const v = got(l.i), i = el('i', ['', 't', 'p', 'c'][v]); if (v > 1) n++; i.title = l.n; g.append(i); } s.append(g); } s.setAttribute('role', 'img'); s.setAttribute('aria-label', `ผ่าน ${n} จาก ${Q.lessons.length} บท`); return s; }
export const key = Q => { const k = (c, t) => { const s = div('strip', el('span', '', el('i', c))); return el('span', '', s, t); }; return div('key', k('c', 'ผ่าน ไม่พลาดเลย'), k('p', 'ผ่าน'), k('t', 'ลองแล้วยังไม่ผ่าน'), k('', 'ยังไม่เรียน')); };
export const lessons = () => fetch('../data/learn.json', { cache: 'no-cache' }).then(r => r.json());

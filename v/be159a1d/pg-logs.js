// /logs: a folder a month, in it one file that grows with every question. Only the owner opens it.
import { $, el, div, p, btn, num, when, clock, day, monthName, size, call, save, toast, word, sure, enter, leave } from './pg.js';
import { groupOf } from './logrow.js';
const box = $('main'), NS = 'http://www.w3.org/2000/svg', pic = d => { const s = document.createElementNS(NS, 'svg'), q = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); q.setAttribute('d', d); s.append(q); return s; };
const FOLDER = 'M3 6.500h6.500l2 2.500H21v10.500H3z', FILE = 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 15.500h6'; let M = null;
const way = m => { const h = div('path', 'logs/'); if (m) h.append(m + '/'); return h; };
async function top() {
  history.replaceState(null, '', location.pathname); box.replaceChildren(p('fine', 'กำลังอ่านรายการ')); try { M = (await call('GET', '/logs')).months; } catch (e) { fail(e, top); return; }
  const n = M.reduce((a, m) => a + m.n, 0); box.replaceChildren(way(), p('', 'ทุกคำถามที่คนถามคุณมาณพ (AI จำลอง) บนเว็บสาธารณะ ถูกบันทึกเองทันที หนึ่งโฟลเดอร์ต่อเดือน ไฟล์ของเดือนนี้ยาวขึ้นเรื่อยๆ ดาวน์โหลดเมื่อไรก็ได้ข้อมูลถึงวินาทีนั้น'),
    M.length ? el('ul', 'list', M.map(m => { const b = el('button', 'file', pic(FOLDER), el('span', '', el('b', '', m.m), el('small', '', `${monthName(m.m)} · ${num(m.n)} คำถาม · ล่าสุด ${when(m.b)}`)), el('span', '', '›')); b.type = 'button'; b.onclick = () => month(m); return el('li', '', b); })) : p('card', 'ยังไม่มีบทสนทนา เมื่อมีคนถามคำถามแรก โฟลเดอร์ของเดือนนั้นจะขึ้นตรงนี้'),
    ...(M.length ? [btn(`ดาวน์โหลดทุกเดือนรวมเป็นไฟล์เดียว ${num(n)} คำถาม`, b => save('/logs/talk-all.csv', 'talk-all.csv', b), 'wide')] : []), foot());
}
async function month(m) {
  history.replaceState(null, '', '#' + m.m); const name = `talk-${m.m}.csv`, go = b => save(`/logs/${m.m}/${name}`, name, b), look = div(''); look.append(p('fine', 'กำลังสรุปเดือนนี้'));
  box.replaceChildren(btn('‹ ทุกเดือน', top, 'quiet'), way(m.m), div('file', pic(FILE), el('span', '', el('b', '', name), el('small', '', `${num(m.n)} คำถาม จาก ${num(m.visits)} ครั้งที่เข้ามาคุย · ${size(m.bytes)}`)), el('span')), btn('ดาวน์โหลดไฟล์นี้', go, 'go wide'), p('fine', 'เปิดใน Excel ได้เลย คอลัมน์คือ เวลา รหัสการเข้าชม หัวข้อ วิธีตอบ คำถาม คำตอบ และเทศกาล ชื่อ เบอร์โทร อีเมล และเลขยาวๆ ถูกตัดออกก่อนบันทึก'), look, foot()); scrollTo(0, 0);
  try {
    const s = await call('GET', '/logs/look/' + m.m), top1 = Math.max(1, ...s.groups.map(g => g[1])), qa = r => el('li', '', el('small', '', `${day(Date.parse(r.t + ':00+07:00'))} ${r.t.slice(11, 16)} · ${groupOf(r.k)} · รหัส ${r.v}`), p('', r.k === 'quiet' ? '(เรื่องอ่อนไหว ไม่เก็บข้อความ)' : r.q || '(ไม่มีข้อความ)'), r.a ? p('a', r.a) : null);
    look.replaceChildren(div('tiles', div('tile', el('b', '', num(s.n)), el('span', '', 'คำถาม')), div('tile', el('b', '', num(m.visits)), el('span', '', 'ครั้งที่เข้ามาคุย')), div('tile', el('b', '', s.n ? Math.round((s.n - s.none) / s.n * 100) + '%' : '0%'), el('span', '', 'มีคำตอบให้'))), el('h2', '', 'ถามเรื่องอะไรมากที่สุด'), div('card', div('hbars', s.groups.map(([t, n]) => { const i = el('i'); i.style.width = n / top1 * 100 + '%'; return div('', el('span', '', t), el('b', '', num(n)), div('bar', i)); }))),
      s.open.length ? [el('h2', '', 'คำถามที่ยังไม่มีคำตอบ'), div('card', el('ul', 'qa', s.open.map(qa)))] : '', el('h2', '', 'ล่าสุด'), div('card', el('ul', 'qa', s.last.slice(0, 12).map(qa)), s.last.length > 12 ? el('details', '', el('summary', '', `ดูอีก ${s.last.length - 12} คำถาม`), el('ul', 'qa', s.last.slice(12).map(qa))) : null)); look.replaceChildren(...[...look.childNodes].flat());
  } catch (e) { look.replaceChildren(p('say bad', word(e))); }
}
function foot() { // somebody asks to be taken out
  const i = el('input'); i.placeholder = 'รหัส 5 ตัว เช่น K7MPQ'; i.maxLength = 12; i.autocapitalize = 'characters'; i.setAttribute('aria-label', 'รหัสการเข้าชม'); return div('', el('details', 'foot', el('summary', '', 'มีคนขอให้ลบบทสนทนา'), p('', 'ให้เจ้าตัวบอกรหัสที่อยู่ใต้ช่องคุย ระบบจะลบทุกคำถามของการเข้าชมครั้งนั้น และทำไฟล์ CSV ใหม่'), div('row', i, btn('ลบ', b => { if (i.value.trim().length < 3) { toast('ใส่รหัสก่อน', 'bad'); return; } sure(b, 'แตะอีกครั้ง', async () => { try { const r = await call('POST', '/logs', { visit: i.value.trim() }); toast(r.n ? `ลบแล้ว ${r.n} คำถาม` : 'ไม่พบรหัสนี้', r.n ? 'good' : 'bad'); if (r.n) top(); } catch (e) { toast(word(e), 'bad'); } }); }, 'bad'))), btn('ออกจากระบบ', leave, 'quiet'));
}
const fail = (e, f) => { if (e.code === 'log_in' || e.code === 'owner_only') { location.reload(); return; } box.replaceChildren(p('say bad', word(e)), btn('ลองอีกครั้ง', f)); };
enter(box, 'owner', async () => { const h = location.hash.slice(1); await top(); const m = M?.find(m => m.m === h); if (m) month(m); });

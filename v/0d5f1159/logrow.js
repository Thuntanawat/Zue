// One exchange with the AI figure of the CEO as a line of the log: what is taken out first, which subject it belongs to, how it looks in the file.
// The same words are used by the page in the visitor's browser, by the server that writes the monthly file, and by the page where the owner reads it.
const FEST = ['', 'สงกรานต์', 'คริสต์มาส', 'ปีใหม่', 'วาเลนไทน์'], HOW = { set: 'ชุดคำตอบ', claude: 'Claude ตอบ', none: 'ยังไม่มีคำตอบ' };
const G = [
  ['สินเชื่อและเงินไชโย', 'loanq rate docs apply branch bank rival chaiyo debt callno scam borrow biz money'],
  ['AutoX และผู้บริหาร', 'about value ceo bio opinion figures invest economy customer risk song others real maker who can sign'],
  ['ติดต่อทีมหรือขอพบ', 'contact team meet phone message it secret leave tour'],
  ['งานและอาชีพ', 'job interview youth lead team2 sub boss grow quit pay newbie kpi task meeting present time decide fail tired success book replace dream goal advice'],
  ['เสนอไอเดีย', 'pitch pitchstop'], ['ข้อมูล AI และบทเรียน', 'data ai learn'], ['สถานที่ใน SCB Park', 'floors where toilet food'],
  ['ไม่พอใจหรือร้องเรียน', 'complain angry dumb scold'], ['เรื่องอ่อนไหว', 'quiet crisis listen grief ill heart politics royal faith private rude fraud lonely drive'], ['ยังไม่มีคำตอบ', 'none en0']
], CHAT = 'ทักทาย อวยพร คุยเล่น';
export const QUIET = new Set('crisis listen grief ill heart politics royal faith private rude fraud lonely drive tired boss sub scold'.split(' '));
export const groupOf = k => G.find(g => g[1].split(' ').includes(k))?.[0] || CHAT;

/** takes out what could point to a person. names: what the visitor has told the figure about himself */
export function mask(t, names = []) {
  t = String(t || '').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0xe50); for (const n of names) if (n && [...n].length > 1) t = t.split(n).join('[ชื่อ]');
  t = t.replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[ลิงก์]').replace(/[^\s@,;:]+@[^\s@]+\.[a-z]{2,}/gi, '[อีเมล]').replace(/(ไลน์\s*(?:id|ไอดี)?\s*[:=]?\s*|\bline\s*(?:id|ไอดี)\s*[:=]?\s*|(?:ไอจี|เฟส(?:บุ๊ก|บุ๊ค)?|\big|\bfacebook|\bfb)\s*[:=]\s*)@?[a-z0-9._-]{4,}/gi, '$1[ไอดี]').replace(/(^|\s)@[a-z0-9._]{3,}/gi, '$1[ไอดี]')
    .replace(/((?:ผม|ดิฉัน|ฉัน|หนู|เรา|กระผม|พี่|น้อง)\s*ชื่อ(?:เล่น|จริง)?(?:ว่า)?\s*|นามสกุล\s*|my name is\s+)(?!อะไร|\[)[^\s,.!?]{1,40}/gi, '$1[ชื่อ]').replace(/(?:นางสาว|น\.ส\.|นาย(?!ก|จ้าง|หน้า|ทุน|แบบ|อำเภอ|ทะเบียน|แพทย์|พล|สถานี|ตำรวจ|ทหาร)|นาง(?!ฟ้า|เอก|แบบ))\s?[\u0e01-\u0e4e]{2,20}\s+[\u0e01-\u0e4e]{2,25}/g, '[ชื่อ]')
    .replace(/บ้านเลขที่\s*\S+/g, 'บ้านเลขที่ [ที่อยู่]').replace(/(ทะเบียน(?:รถ)?\s*[:=]?\s*)\d?\s?[ก-ฮ]{1,3}\s?-?\s?\d{1,4}/g, '$1[เลขทะเบียน]').replace(/(^|\D)\d[ก-ฮ]{2}[\s-]?\d{1,4}(?!\d)/g, '$1[เลขทะเบียน]')
    .replace(/\+?\d(?:[\s.\-()/]?\d){6,}/g, (m, at, s) => { const d = m.replace(/\D/g, ''); return /^\d{1,2}[.:]\d\d\s?-\s?\d{1,2}[.:]\d\d$/.test(m) ? m : /^\s*(บาท|ล้าน|แสน|หมื่น|พัน)/.test(s.slice(at + m.length)) && /^\d+$/.test(m) ? m : /^(0\d{8,9}|66\d{8,9})$/.test(d) ? '[เบอร์โทร]' : d.length === 13 ? '[เลขบัตร]' : '[ตัวเลข]'; }); return t.replace(/\s+/g, ' ').trim();
}

/* ---------- one line of the log ---------- */
export const HEAD = ['เวลา', 'รหัสการเข้าชม', 'ลำดับ', 'หน้า', 'กลุ่มหัวข้อ', 'หัวข้อ', 'วิธีตอบ', 'ที่มาของคำถาม', 'คำถาม', 'คำตอบ', 'น้ำเสียง', 'เทศกาล'];
export const row = r => [r.t.replace('T', ' '), r.v, r.n, r.w === 'web' ? 'เว็บสาธารณะ' : 'หน้าใน Claude', groupOf(r.k), r.k, HOW[r.h] || r.h, r.c === 'chip' ? 'ปุ่มแนะนำ' : 'พิมพ์เอง', r.k === 'quiet' ? '(ไม่เก็บข้อความ)' : r.q, r.a, r.m, FEST[r.f] || 'ไม่มี'];
export function csv(L) { const q = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }; return '\ufeff' + [HEAD, ...L.map(row)].map(r => r.map(q).join(',')).join('\r\n'); }
export function stats(L) {
  const g = new Map(); for (const r of L) if (r.h !== 'none') { const k = groupOf(r.k); g.set(k, (g.get(k) || 0) + 1); } const none = L.filter(r => r.h === 'none');
  return { n: L.length, visits: new Set(L.map(r => r.v)).size, none, ok: L.length ? Math.round((L.length - none.length) / L.length * 100) : 0, groups: [...g].sort((a, b) => b[1] - a[1]) };
}

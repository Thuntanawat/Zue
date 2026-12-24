(() => {
  const $ = s => document.querySelector(s), set = (e, t, ok) => { e.textContent = t; e.className = ok === undefined ? '' : ok ? 'ok' : 'no'; }, t0 = performance.now(), took = [0, 0, 0, 0];
  let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch { } set($('#gl'), gl ? 'ใช้ได้' : 'ใช้ไม่ได้', !!gl); set($('#rtc'), window.RTCPeerConnection ? 'ใช้ได้' : 'ใช้ไม่ได้ จะผ่านตัวกลางแทน', !!window.RTCPeerConnection);
  setInterval(() => { netlog.lines.forEach((up, i) => { if (up && !took[i]) took[i] = performance.now() - t0; const e = $('#l' + i); if (up) set(e, `ต่อได้ใน ${(took[i] / 1000).toFixed(1)} วินาที`, true); else if (performance.now() - t0 > 12000) set(e, 'ยังต่อไม่ได้', false); }); }, 300);
  let room = null, mine = '', rtt = new Map(); const ready = claude.use('room').then(r => { room = r; });
  $('#go').onclick = async () => {
    $('#go').disabled = true; $('#go').textContent = 'กำลังเข้าห้องทดสอบ'; await ready; try { await room.presence({ s: 'ตรวจการเชื่อมต่อ', n: 'เครื่อง ' + netlog.id.slice(0, 4) }); } catch { $('#go').disabled = false; $('#go').textContent = 'เข้าไม่ได้ ลองอีกครั้ง'; return; } $('#go').textContent = 'อยู่ในห้องทดสอบแล้ว'; $('#say').hidden = false;
    const ping = () => { mine = 'p' + Date.now(); room.presence({ z: mine }); }; setInterval(ping, 2500); setTimeout(ping, 400);
    room.onPeers(c => { for (const q of c.peers) { if (q.sameTab || q.presence.s !== 'ตรวจการเชื่อมต่อ') continue; const { z, i } = q.presence; if (typeof z === 'string' && z[0] === 'p' && q.seen !== z) { const k = 'e' + q.peer; if (rtt.get(k) !== z) { rtt.set(k, z); room.presence({ i: z }); } } if (i && i === mine && rtt.get('d' + q.peer) !== i) { rtt.set('d' + q.peer, i); rtt.set(q.peer, Date.now() - +i.slice(1)); } } show(); });
  };
  function show() { const P = netlog.R?.P, l = room.peers().filter(q => !q.sameTab && q.presence.s === 'ตรวจการเชื่อมต่อ'); $('#who').replaceChildren(...l.map(q => { const e = document.createElement('li'), d = P?.get(q.peer)?.d, t = rtt.get(q.peer); e.textContent = `เห็น${String(q.presence.n || '').slice(0, 24)} แล้ว ` + (d ? 'ต่อตรงถึงกัน' : 'ผ่านตัวกลาง') + (t !== undefined ? ` ไปกลับ ${t} มิลลิวินาที` : ''); return e; })); }
})();

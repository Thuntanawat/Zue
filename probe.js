(() => {
  const o = document.querySelector('#o'), R = {}, show = () => { o.textContent = Object.entries(R).map(([k, v]) => k.padEnd(30) + v).join('\n'); }, rid = () => Math.random().toString(36).slice(2, 12), U = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4';
  function sock(name, id, f) { const t = performance.now(), w = new WebSocket(`${U}&id=${id}&token=${rid()}`); R[name] = '...'; w.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'OPEN') { R[name] = `open ${(performance.now() - t) | 0}`; f && f(w); } else { const c = (w.c ||= {}); c[m.type] = (c[m.type] || 0) + 1; if (m.type === 'ERROR') R[name] += ' ' + JSON.stringify(m.payload); w.on?.(m); R[name] = R[name].replace(/ \{.*$/, '') + ' ' + JSON.stringify(c); } show(); }; w.onclose = e => { R[name] += ` closed ${e.code} ${e.reason} @${(performance.now() - t) | 0}`; show(); }; return w; }
  const send = (w, dst, n) => w.send(JSON.stringify({ type: 'CANDIDATE', dst, payload: { m: 'x'.repeat(n || 900), r: 'abcdefgh' } }));
  sock('idle', 'tp' + rid());
  setTimeout(() => sock('burst of 12 to nobody', 'tp' + rid(), w => { for (let i = 0; i < 12; i++) send(w, 'tpn' + rid()); }), 1500);
  setTimeout(() => sock('12 spaced 150 ms', 'tp' + rid(), w => { let i = 0; const h = setInterval(() => { send(w, 'tpn' + rid()); if (++i >= 12) clearInterval(h); }, 150); }), 3000);
  setTimeout(() => sock('12 spaced 500 ms', 'tp' + rid(), w => { let i = 0; const h = setInterval(() => { if (w.readyState === 1) send(w, 'tpn' + rid()); if (++i >= 12) clearInterval(h); }, 500); }), 4500);
  setTimeout(() => sock('heartbeats only', 'tp' + rid(), w => { setInterval(() => w.readyState === 1 && w.send('{"type":"HEARTBEAT"}'), 1000); }), 6000);
  setTimeout(() => { const ia = 'tp' + rid(), ib = 'tp' + rid(), L = []; const b = sock('B', ib), a = sock('A to B 5 a second', ia, w => { let i = 0; setInterval(() => { if (w.readyState !== 1 || i++ > 60) return; w.send(JSON.stringify({ type: 'CANDIDATE', dst: ib, payload: { m: Date.now() } })); }, 200); }); b.on = m => { if (m.type === 'CANDIDATE') { L.push(Date.now() - m.payload.m); R['one way ms'] = L.slice(-20).join(' '); } }; }, 7500);
  const t0 = performance.now(); setInterval(() => { R.time = ((performance.now() - t0) / 1000).toFixed(0); show(); }, 1000);
})();

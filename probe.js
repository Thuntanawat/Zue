(() => {
  const o = document.querySelector('#o'), R = {}, show = () => { o.textContent = Object.entries(R).map(([k, v]) => k.padEnd(28) + v).join('\n'); }, hex = u => Array.from(u, v => v.toString(16).padStart(2, '0')).join('');
  const K = noteKey(), KIND = 25117, topic = 'tw1' + hex(crypto.getRandomValues(new Uint8Array(12))); R.key = K.pub.slice(0, 12);
  const ev = async (content) => { const e = { pubkey: K.pub, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['t', topic]], content }; const id = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])))); e.id = hex(id); e.sig = await K.sign(id); return e; };
  const S = [];
  for (const u of ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub', 'wss://relay.snort.social', 'wss://nostr.oxtr.dev', 'wss://relay.nostr.net', 'wss://nostr-pub.wellorder.net', 'wss://nostr.bitcoiner.social']) {
    const k = u.slice(6), st = { got: 0, ok: 0, no: 0, lat: [], why: '' }; const put = () => { R[k] = `${st.open || '...'} ok ${st.ok} no ${st.no} got ${st.got} lat ${st.lat.slice(-6).join(' ')} ${st.why}`; show(); }; put();
    const t = performance.now(), b = new WebSocket(u), a = new WebSocket(u); b.onopen = () => { st.open = `open ${(performance.now() - t) | 0}`; b.send(JSON.stringify(['REQ', 'a1', { kinds: [KIND], '#t': [topic] }])); put(); }; b.onclose = e => { st.why += ' Bclosed ' + e.code; put(); }; a.onclose = e => { st.why += ' Aclosed ' + e.code; put(); };
    b.onmessage = e => { const m = JSON.parse(e.data); if (m[0] === 'EVENT') { st.got++; st.lat.push(Date.now() - +m[2].content.split('|')[0]); } else if (m[0] === 'CLOSED' || m[0] === 'NOTICE') st.why += ' ' + m.slice(1).join(' ').slice(0, 60); else if (m[0] === 'EOSE') st.open += ' eose'; put(); };
    a.onmessage = e => { const m = JSON.parse(e.data); if (m[0] === 'OK') { if (m[2]) st.ok++; else { st.no++; st.why = String(m[3]).slice(0, 80); } } else if (m[0] === 'NOTICE') st.why += ' ' + String(m[1]).slice(0, 60); put(); }; S.push({ a, st });
  }
  let n = 0; const h = setInterval(async () => { if (++n > 24) { clearInterval(h); R.done = 'yes'; show(); return; } for (const s of S) if (s.a.readyState === 1) s.a.send(JSON.stringify(['EVENT', await ev(Date.now() + '|' + 'x'.repeat(900) + n)])); R.sent = n; show(); }, 1000);
})();

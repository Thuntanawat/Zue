// The way from the public page to its database (Supabase, Edge Function "twin"). Inside Claude there is none: there, everything stays on the device.
let u = '';
export const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return [...b].map((v, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + v.toString(16).padStart(2, '0')).join(''); };
export const srv = {
  get on() { return !!u; }, live: 0,
  async init(json) { if (u || !window.claude?.web) return; const c = await json('data/srv.json').catch(() => null); if (/^(https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1|http:\/\/127\.0\.0\.1:\d+)\/twin$/.test(c?.u)) u = c.u; },
  /** m GET or POST; me: card and key of a learner. Fails with a code: 'offline' when nobody answers */
  async call(m, p, body, me, last) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let r, j = null;
    try { r = await fetch(u + p, { method: m, headers: me ? { 'x-twin-me': me } : undefined, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: c.signal, keepalive: !!last }); j = await r.json(); } catch { throw Object.assign(Error('offline'), { code: 'offline' }); } finally { clearTimeout(t); }
    if (!r.ok) throw Object.assign(Error(j?.error || r.status), { code: j?.error || 'broken', status: r.status }); return j;
  }
};

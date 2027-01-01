// The face finder in the background, so that the page keeps moving. Everything stays on this device.
import { faceKit, portrait } from './face.js';
let kit = null, data = null, photo = null, faces = [];
self.onmessage = e => {
  const m = e.data; try {
    if (m.nets) { kit = faceKit(m.nets, m.buf); data = m.data; return; }
    if (m.photo) { photo = m.photo; faces = kit.find(photo).slice(0, 6).filter(f => f.s > .5).map(f => ({ f, r: kit.read(photo, f) })).filter(q => q.r.flag > .5).map(q => ({ pts: q.r.pts, x: q.f.x, y: q.f.y, w: q.f.w, s: q.f.s })); faces.sort((a, b) => b.w - a.w); self.postMessage({ id: m.id, faces: faces.map(({ x, y, w, s }) => ({ x, y, w, s })) }); return; }
    if (m.pick !== undefined) { const p = portrait(photo, faces[m.pick].pts, data); self.postMessage({ id: m.id, ...p }, [p.rgba.buffer]); }
    if (m.forget) { photo = null; faces = []; }
  } catch (x) { self.postMessage({ id: m.id, error: String(x && x.message || x) }); }
};

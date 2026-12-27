// VR mode: the phone is a window into the place. Whoever turns the phone turns the head: left and right, up and down, by the motion sensors of the phone.
// The way the phone is held when the mode starts counts as looking straight ahead, so the picture does not jump, sitting or standing.
const D2R = Math.PI / 180, { sin, cos, atan2, asin, hypot, min, max, abs } = Math, clamp = (x, a, b) => min(b, max(a, x)), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
const turn = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; }, TOP = 1.4;
let A = null, on = false, raw = null, S = null, tilt = null, last = null, since = 0, lock = null, soft = 0;

/** right and up of the screen and the way out of its back, as directions of the world (a, b, height), from the three angles the phone reports and the way its screen is turned */
export function pose([al, be, ga], angle = 0) {
  const a = al * D2R, b = be * D2R, g = ga * D2R, o = angle * D2R, cA = cos(a), sA = sin(a), cB = cos(b), sB = sin(b), cG = cos(g), sG = sin(g);
  const X = [cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG], Y = [-cB * sA, cA * cB, sB], c = cos(o), s = sin(o);
  return { r: X.map((v, i) => v * c - Y[i] * s), u: X.map((v, i) => v * s + Y[i] * c), f: [-(cG * sA * sB + cA * sG), -(sA * sG - cA * cG * sB), -cB * cG] };
}
/** the view of an eye that sits in the phone, tipped up from its back by t */
export function view({ r, u, f }, t) {
  const c = cos(t), s = sin(t), w = f.map((v, i) => v * c + u[i] * s), pitch = asin(clamp(w[2], -1, 1)), yaw = atan2(w[1], w[0]), sy = sin(yaw), cy = cos(yaw), sp = sin(pitch);
  return { yaw, pitch, roll: atan2(dot(r, [-cy * sp, -sy * sp, cos(pitch)]), dot(r, [sy, -cy, 0])) };
}
/** how far the eye must be tipped so that it looks at a wanted height */
export const level = ({ u, f }, p) => asin(clamp(sin(p) / (hypot(f[2], u[2]) || 1), -1, 1)) - atan2(f[2], u[2]);

const hear = e => { if (e.alpha === null || e.beta === null || e.gamma === null || !Number.isFinite(e.beta)) return; raw = [e.alpha || 0, e.beta, e.gamma]; };
const angle = () => screen.orientation?.angle ?? window.orientation ?? 0;
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }      // looking around touches nothing: the screen must not go dark meanwhile
function set(v) { on = v; raw = S = tilt = last = null; soft = 0; since = performance.now(); document.body.classList.toggle('vr', v); const b = document.querySelector('#vrb'); b.setAttribute('aria-pressed', v); if (v) { addEventListener('deviceorientation', hear); awake(); } else { removeEventListener('deviceorientation', hear); lock?.release?.().catch(() => { }); lock = null; } }
const no = () => A.note(window.claude?.web ? 'เบราว์เซอร์นี้ยังไม่ให้ใช้เซนเซอร์ เปิดลิงก์นี้ใน Safari หรือ Chrome แล้วกด VR อีกครั้ง ถ้าเคยกดไม่อนุญาต ให้ปิดแท็บแล้วเปิดใหม่' : 'หน้านี้ใช้เซนเซอร์ของมือถือไม่ได้ โหมด VR ใช้ได้ที่ thuntanawat.github.io/Zue');
async function press() { // the question of an iPhone may only be asked straight from a tap
  if (on) { set(false); A.note('ปิดโหมด VR แล้ว ลากเพื่อมองรอบตัวได้เหมือนเดิม'); return; } const D = window.DeviceOrientationEvent; if (!D) { no(); return; }
  if (D.requestPermission) { let ok = ''; try { ok = await D.requestPermission(); } catch { } if (ok !== 'granted') { no(); return; } } set(true); A.wake(); A.note('หันมือถือไปทางไหน ภาพจะหันตามไปทางนั้น ใช้คันโยกเดินได้เหมือนเดิม กด VR อีกครั้งเพื่อปิด');
}
export const vr = {
  get on() { return on; }, test: { set, press, get tilt() { return tilt; }, hear },
  init(api) { A = api; const b = document.querySelector('#vrb'); b.hidden = !A.coarse; b.onclick = press; document.addEventListener('visibilitychange', () => { if (on && document.visibilityState === 'visible') { last = null; awake(); } }); },
  /** a finger still turns the view; up and down it changes where straight ahead is */
  tip(d) { if (tilt !== null) tilt += d; },
  /** hold: something else leads the eyes for a while (a lesson); afterwards it goes on from where the view is */
  step(dt, cam, hold) {
    if (!on || !raw) { if (cam.roll) cam.roll = abs(cam.roll) < .002 ? 0 : cam.roll * Math.exp(-dt * 9); if (on && performance.now() - since > 2500) { set(false); A.note('เครื่องนี้ไม่ส่งข้อมูลการหมุนมาให้ จึงเปิดโหมด VR ไม่ได้'); } return; }
    const p = pose(raw, angle()), k = 1 - Math.exp(-dt / .045); S = S ? { r: unit(S.r.map((v, i) => v + (p.r[i] - v) * k)), u: unit(S.u.map((v, i) => v + (p.u[i] - v) * k)), f: unit(S.f.map((v, i) => v + (p.f[i] - v) * k)) } : p; if (tilt === null) tilt = level(S, clamp(cam.pitch, -.6, .6));
    const q = view(S, tilt); if (hold) { last = null; soft = 0; if (cam.roll) cam.roll *= Math.exp(-dt * 9); return; } if (abs(q.pitch) > TOP + .06) { last = null; cam.pitch = clamp(q.pitch, -TOP, TOP); return; }
    if (last !== null) cam.yaw += turn(last, q.yaw); last = q.yaw; soft = min(1, soft + dt / .35); cam.pitch += (clamp(q.pitch, -TOP, TOP) - cam.pitch) * (soft < 1 ? soft : 1); cam.roll = q.roll * soft * clamp((TOP - abs(q.pitch)) / .3, 0, 1);
  }
};

// One climb: runway, take-off, clouds, sun, moon. The scroll says where to be; the scene then flies there at its own
// steady pace, so a slow scroll, a fast one and a jump from the menu all look equally smooth.
// The page reads the same without any of it: there is a plain gradient behind the words.
import { makeSky, mixStop } from './sky.js?v=1';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), step = (a, b, v) => ease(clamp((v - a) / (b - a)));
const veil = $('.veil'), hold = $('#plane'), copy = $('.hero .pin'), [first, second] = $$('.moment .pin'), main = $('main'), links = $$('.stops a'), stops = $('.stops'), steps = $$('.steps li'), mark = $('.steps i');
let quality = 1, slow = 0, dense = null, sky = null, plane = null, W = 0, H = 0, at = [], spots = {}, tabs = [];
try { sky = makeSky($('#sky')); } catch (e) { console.warn(e); }
if (sky) document.documentElement.classList.add('air');

function measure() {
  W = innerWidth; H = $('#sky').clientHeight || innerHeight;
  const y0 = scrollY, box = e => { const r = e.getBoundingClientRect(); return { top: r.top + y0, h: r.height, end: r.bottom + y0 }; };
  const [first, rank, sun] = $$('.moment').map(box), hero = box($('.hero')), land = box($('.land')), end = box($('.end')), roll = Math.max(H * .5, hero.h - H);
  spots = { hero, roll, first, rank, sun, land, end, about: box($('#about')) };
  // The sky holds still while there is something to read and changes in the space between.
  at = [[0, 1.2], [roll, 1.2], [first.top - H * .1, 2], [first.end - H, 2], [first.end - H * .4, 3], [rank.top - H * .85, 3], [rank.top - H * .3, 4], [sun.end - H, 4]];
  for (const e of $$('[data-sky]')) { const b = box(e), k = +e.dataset.sky; at.push([b.top - H * (k === 5 ? .7 : .4), k], [Math.max(b.top, b.end - H * .8), k]); }
  at.push([land.top, 10]);
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  tabs = links.map(a => ({ a, top: $(a.getAttribute('href')).getBoundingClientRect().top + y0 - pad - (parseFloat(getComputedStyle($(a.getAttribute('href'))).scrollMarginTop) || 0) - 8, x: a.offsetLeft + a.offsetWidth / 2 }));
  dense = null; plane?.size(W, H);
}
const skyAt = y => { for (let i = 1; i < at.length; i++) if (y < at[i][0]) { const [a, p] = at[i - 1], [b, q] = at[i]; return mix(p, q, ease(clamp((y - a) / Math.max(1, b - a)))); } return 10; };

// A value that follows a goal like something with weight: it eases off, never goes faster than `max`, and eases in.
const glide = (o, goal, dt, w = 7, max = 1e9) => { if (calm.matches) { o.x = goal; o.v = 0; return o.x; }
  for (let n = 2, h = dt / n; n--;) { o.v = clamp(o.v + (w * w * (goal - o.x) - 2 * w * o.v) * h, -max, max); o.x += o.v * h; } if (Math.abs(goal - o.x) < 1e-4 && Math.abs(o.v) < 1e-3) { o.x = goal; o.v = 0; } return o.x; };
const toward = (v, goal, by) => v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by);

// The scenes with a plane in them. Each has its own clock (t), its own fade (show), and a place in the sky (f) where it belongs.
const bob = T => Math.sin(T * .8) * .011 + Math.sin(T * 1.7) * .003, sway = T => Math.sin(T * .55) * .075 + Math.sin(T * 1.3) * .02;
const scenes = {
  // stands, rolls, lifts its nose, climbs away
  take: { t: { x: 0, v: 0 }, show: 1, pose(t, T, wide) { const up = step(.42, 1.1, t), away = step(.5, 1.15, t), k = wide ? Math.min(W * .43, H * .72) : W * .86, ground = .5 + (wide ? .2 : .3) + .13 - k * .087 / H;
    return { x: mix(wide ? .94 - k / 2 / W : .5, wide ? .74 : .62, away), y: mix(ground, wide ? .27 : .3, up) + bob(T) * up, k: mix(k, W * (wide ? .05 : .1), away), yaw: mix(wide ? -.16 : -.1, .95, away), nose: mix(Math.sin(T * 1.1) * .0035, .24, step(.34, .5, t)), roll: -.2 * step(.6, .9, t) + sway(T) * up, gear: 1 - step(.56, .72, t), shade: 1 - step(.42, .52, t), v: .5 * step(.1, .4, t), grow: 1 - step(1.02, 1.22, t) }; } },
  // a shape in the cloud
  cloud: { t: { x: 0, v: 0 }, show: 0, pose: (t, T, wide) => ({ x: .5, y: mix(.58, .42, t) + bob(T), k: W * (wide ? .3 : .62), yaw: -.35, nose: .26, roll: -.1 + sway(T), v: .3, a: .75 * step(0, .3, t) * (1 - step(.7, 1, t)) }) },
  // comes up beside the sun, then heads for it
  sun: { t: { x: 0, v: 0 }, show: 0, pose(t, T, wide) { const inn = step(0, .5, t), out = step(.62, 1, t), sx = wide ? .5 + .439 * H / W : .77;
    return { x: mix(mix(wide ? .24 : .3, wide ? .36 : .42, inn), Math.min(.77, sx), out), y: mix(mix(.86, wide ? .52 : .64, inn), wide ? .585 : .66, out) + bob(T) * (1 - out), k: W * mix(mix(.1, wide ? .36 : .66, inn), .008, out), yaw: mix(mix(.5, -.22, inn), .5, out), nose: mix(.16, .04, inn), roll: mix(-.25, 0, inn) + sway(T), pitchx: .06, v: .4, grow: step(0, .22, t) * (1 - step(.9, 1, t)) }; } }
};
let away = false, live = null, ink = 1;
function fly(y, f, dt, T) { // returns the one plane to draw, if any
  const { roll, first, rank, sun } = spots, wide = W > 760, { take, cloud, sun: by } = scenes;
  const span = (a, b) => clamp((y - a) / (b - a)), inside = v => v > 0 && v < 1;
  const want = { take: y < first.end - H * .5 && f < (take.show > .02 || away ? 2.4 : .2), cloud: 0, sun: 0 }, c = span(first.end - H * .45, rank.top - H * .75), u = span(sun.top - H * .55, sun.end - H);
  want.cloud = inside(c) && Math.abs(f - 3) < .5; want.sun = inside(u) && Math.abs(f - 4) < .45;
  if (calm.matches) return y < H * .4 ? take.pose(0, T, wide) : null;
  // One scroll starts the take-off and it then plays to the end by itself. Scrolling back up brings the plane back down.
  if (take.show < .02) take.t.x = away ? 1.3 : 0; else take.t.x = toward(take.t.x, away ? 1.3 : 0, dt * (away ? (y > first.top ? .55 : .38) : .75));
  for (const [q, goal] of [[cloud, c], [by, u]]) if (q.show < .02) { q.t.x = goal; q.t.v = 0; } else glide(q.t, goal, dt, 6, 1.1);
  if (!live || scenes[live].show < .02) live = Object.keys(want).find(k => want[k]) || null;
  for (const k in scenes) scenes[k].show = toward(scenes[k].show, k === live && want[k] ? 1 : 0, dt * 3.2);
  if (!live || live === 'take' && take.t.x > 1.22) return null;
  const p = scenes[live].pose(scenes[live].t.x, T, wide); p.a = (p.a ?? 1) * ease(scenes[live].show); return p;
}
// The moon: small and far while you read about me, close at the end. It stays tied to the page so it never sits on the words.
const near = { x: 0, v: 0 }, far = { x: 0, v: 0 };
function moonAt(y, f, dt) {
  const { about, land, end } = spots, wide = W > 900, night = calm.matches ? 1 : step(7.9, 8.9, f), seen = glide(far, step(about.top - H * .7, about.top - H * .1, y), dt, 7, 2), t = glide(near, step(land.top - H * .6, land.top + H * .1, y), dt, 6, 1.3), a = clamp((wide ? seen : t) * night); if (a < .005) return null;
  const small = wide ? { x: .87, y: mix(.42, .27, seen), r: Math.min(W * .05, 74) } : { x: .5, y: .75, r: W * .1 }, r = mix(small.r, Math.min(H * .33, W * .4), t);
  return { x: mix(small.x, .5, t), y: Math.min(mix(small.y, wide ? .52 : .5, t), (end.top - y - r - 26) / H), r, t, t2: clamp((y - land.top + H * .2) / (land.h * .6)), a };
}
function menu(y) {
  let i = 0; while (i < tabs.length - 1 && y >= tabs[i + 1].top) i++;
  const now = y < tabs[0].top - 10 ? -1 : i;
  if (now !== menu.now) { menu.now = now; links.forEach((l, j) => j === now ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); if (stops.scrollWidth > stops.clientWidth) stops.scrollTo({ left: Math.max(0, tabs[i].x - stops.clientWidth / 2), behavior: calm.matches ? 'auto' : 'smooth' }); }
}
function ladder(y, f) { // which step of the climb the scene is really at
  const p = f < 1 ? Math.max(f, clamp(scenes.take.t.x * 1.7)) : f < 3 ? 1 + (f - 1) / 2 : f < 4 ? f - 1 : 3 + (f - 4) / 6, now = Math.round(p);
  mark.style.transform = `scaleY(${(p / 4).toFixed(4)})`; steps[0].parentElement.classList.toggle('tell', y < spots.sun.end - H * .9 || y > spots.land.top - H * .3);
  if (now !== ladder.now) { ladder.now = now; steps.forEach((l, j) => { l.classList.toggle('on', j === now); l.classList.toggle('past', j < now); }); }
}
// The opening is a ride with three stops: the runway, the first win, the second win. One scroll, swipe or key press plays
// the whole way to the next stop, however hard or soft it was. After the last stop the page scrolls as usual.
let ride = null, rested = 0;
const halts = () => [0, spots.first.top + H * .1, spots.rank.top + H * .1];
const roll = ms => { if (!ride) return; ride.t0 ??= ms; const u = clamp((ms - ride.t0) / ride.ms); scrollTo({ top: mix(ride.from, ride.to, ride.path(u)), behavior: 'instant' }); if (u === 1) { ride = null; rested = ms; } };
const linger = u => u - Math.sin(4 * Math.PI * u) * .076; // slows down in the middle, inside the cloud
function ridesOn(dir) { // true if this scroll belongs to the ride, not to the page
  const [, , end] = halts(), now = ride ? ride.to : scrollY; if (!sky || calm.matches || main.classList.contains('trip')) return false;
  return ride ? true : dir > 0 ? now < end - H * .15 : now > 2 && now <= end + 4;
}
function depart(dir) {
  const h = halts(), now = ride ? ride.to : scrollY, dirNow = ride ? Math.sign(ride.to - ride.from) : 0; if (ride && dir === dirNow) return;
  const to = dir > 0 ? h.find(v => v > now + H * .15) : h.findLast(v => v < now - H * .15) ?? 0; if (to === undefined) return;
  const clouds = Math.max(to, scrollY) > h[1] + H * .5; ride = { from: scrollY, to, path: clouds && Math.abs(to - scrollY) > H * 2 ? linger : ease, ms: clouds ? 3200 : dir > 0 ? 2500 : 1500 };
}
let pulse = { t: 0, d: 0, used: false, page: false };
addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || e.target.closest?.('header')) return;
  const dir = Math.sign(e.deltaY), size = Math.abs(e.deltaY), t = performance.now();
  // A trackpad keeps sending ever smaller steps after a flick. Only a pause, a turn or a fresh push counts as a new scroll.
  if (t - pulse.t > 160 || Math.sign(pulse.d) !== dir || size > Math.abs(pulse.d) * 2.2 + 6 || !ride && t - rested > 700 && size >= Math.abs(pulse.d) && size > 20) pulse.used = pulse.page = false;
  pulse.t = t; pulse.d = e.deltaY;
  const end = halts()[2]; if (sky && !calm.matches && !ride && dir < 0 && scrollY > end + 4 && scrollY + e.deltaY < end) { e.preventDefault(); pulse.used = true; ride = { from: scrollY, to: end, path: ease, ms: 500 }; return; } // coming back up: stop at the second win first
  if (!ridesOn(dir)) { pulse.page = true; return; } e.preventDefault();
  if (pulse.page) { pulse.page = false; pulse.used = true; if (dir < 0 && !ride) ride = { from: scrollY, to: end, path: ease, ms: 500 }; } // the page's own scroll ran past the stop
  if (!pulse.used) { pulse.used = true; depart(dir); }
}, { passive: false });
let finger = null;
addEventListener('touchstart', e => { finger = e.touches.length === 1 && !e.target.closest('header') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, mine: null } : null; }, { passive: true });
addEventListener('touchmove', e => { if (!finger || e.touches.length !== 1) return; const dy = finger.y - e.touches[0].clientY, dx = finger.x - e.touches[0].clientX;
  if (finger.mine === null) { if (Math.abs(dy) < 2 && Math.abs(dx) < 2) return; finger.mine = Math.abs(dy) >= Math.abs(dx) && ridesOn(Math.sign(dy)); }
  if (!finger.mine) return; if (e.cancelable) e.preventDefault(); if (!finger.used && Math.abs(dy) > 18) { finger.used = true; depart(Math.sign(dy)); } }, { passive: false });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('a,button,input,textarea') && e.key === ' ') return;
  const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' && !e.shiftKey ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0; if (!dir || !ridesOn(dir)) return; e.preventDefault(); if (!e.repeat) depart(dir); });

// Things that keep going by themselves: the birds' single pass, the distance flown, and where the pointer leans the view.
let birds = -.09, flown = 0, trav = 0, rise = 0, aim = [0, 0], look = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = [e.clientX / W - .5, .5 - e.clientY / H]; }, { passive: true });
const at1 = { x: null, v: 0 }, lift = { x: 0, v: 0 }, words = { x: 1, v: 0 }, win = { x: 0, v: 0 };
let y = scrollY, last = -1, lastSky = 0, was = scrollY;
// While the page opens, the browser may jump to a shared link's section or to where you were. Start the sky there instead of flying to it.
let opening = true; document.documentElement.style.scrollBehavior = 'auto'; const opened = () => setTimeout(() => { opening = false; document.documentElement.style.scrollBehavior = ''; }, 500); if (document.readyState === 'complete') opened(); else addEventListener('load', opened);
function frame(ms) {
  const T = calm.matches ? 2 : ms / 1000, dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; roll(ms); y = scrollY;
  const moved = y - was; was = y; if (opening && moved && !ride && (location.hash || Math.abs(moved) > H)) at1.x = null;
  if (moved > 0 && y > 6) away = true; else if (moved < 0 && y < spots.roll * .8 || y < 2) away = false;
  if (at1.x === null) { away = y > 6; scenes.take.t.x = away ? 1.3 : 0; scenes.take.show = away ? 0 : 1; }
  // Where the sky should be. While the plane is taking off, the ground drops away with it, whatever the scroll does.
  const tk = scenes.take.t.x, ground = tk < .42 ? 0 : tk < .8 ? ease((tk - .42) / .38) : tk < 1 ? 1 + ease((tk - .8) / .2) * .2 : 9, goal = calm.matches ? (y < H * .4 ? 0 : skyAt(y)) : y < spots.first.end - H * .5 ? Math.min(ground, away ? skyAt(y) : 0) : skyAt(y);
  if (at1.x === null) at1.x = goal; const f = glide(at1, goal, dt, 7, 4.6), s = mixStop(f), tall = H > W; if (tall) s.hz = Math.min(s.hz, mix(-.3, -.41, clamp(f - 4)));
  const low = 1 - glide(lift, step(spots.rank.end - H * .8, spots.sun.top + H * .1, y), dt, 6, 1.5);
  if (f > 2 && f < 5) { s.sun = [s.sun[0], s.sun[1] - .175 * low * clamp(f - 3), s.sun[2]]; if (tall) { s.disc = Math.min(s.disc, .0032); s.sun[1] -= .07 * clamp(f - 3); } } // the sun stays low until the numbers are gone
  if (s.sun[0] > 0) s.sun = [Math.min(s.sun[0], .27 * W / H * s.sun[2] / 1.15), s.sun[1], s.sun[2]];
  // The ground needs more detail than the clouds do. On a slow device, use fewer pixels instead of dropping frames.
  if (sky && dt > .03 && !document.hidden) { if (++slow > 40 && quality > .25) { slow = 0; quality *= .6; dense = null; } } else slow = Math.max(0, slow - 1);
  const d = s.dk > 0 ? 300000 : 800000; if (sky && d !== dense) { dense = d; sky.size(W, H, d * quality); lastSky = 0; }
  const up = clamp(f * 1.5), go = calm.matches ? 0 : at1.v; flown += calm.matches ? 0 : dt * 13 * up * (1 + f); trav += go * dt * .16; rise += go * dt * .9;
  look = look.map((v, i) => v + (aim[i] - v) * (1 - Math.exp(-dt * 3))); const lean = calm.matches ? [0, 0] : [look[0] + Math.sin(T * .23) * .34, look[1] + Math.sin(T * .31) * .3];
  s.hz += lean[1] * .022 * up;
  if (sky && (at1.v || calm.matches || ms - lastSky > 32)) { sky.draw(s, T, trav, 190 * clamp(tk - .05, 0, 3) ** 2 + flown, rise + T * .012, lean[0] * .05); lastSky = ms; }
  if (moved || !frame.once) { frame.once = true; menu(y); }
  ladder(y, f); veil.style.opacity = (clamp((f - 4.3) * 2) * .85).toFixed(3);
  // The words of the opening leave as the plane rolls; the first win arrives once it has gone.
  copy.style.setProperty('--o', calm.matches ? 1 : clamp(glide(words, away ? 0 : 1, dt, 9)).toFixed(3)); copy.classList.toggle('gone', !calm.matches && away);
  first.style.setProperty('--g', calm.matches || !sky || y > spots.first.end - H ? (win.x = 1) : clamp(glide(win, tk > 1.08 || scenes.take.show < .02 ? 1 : 0, dt, 5)).toFixed(3));
  second.style.setProperty('--g', calm.matches || !sky ? 1 : clamp((f - 3.2) / .55).toFixed(3)); // the second win waits for the cloud to clear
  if (plane) { const p = fly(y, f, dt, T), m = moonAt(y, f, dt); let q = p;
    if (m && m.t > .55) q = { x: m.x + mix(-.1, .06, m.t2) * m.r * 2 / W, y: m.y + .04 * m.r / H + bob(T) * .6, k: m.r * .62, yaw: -.3, nose: .05 + bob(T), roll: sway(T), pitchx: .05, v: .15, grow: step(.6, .95, m.t) }; else if (m) q = null;
    if (!calm.matches && birds < 1 && !document.hidden) birds = f > 2.3 ? 1 : birds + dt / 17; const flock = birds > 0 && birds < 1 && !calm.matches ? { t: birds } : null;
    ink = m ? m.a : p ? p.a ?? 1 : toward(ink, 1, dt * 2); hold.style.opacity = ink.toFixed(3); plane.draw(q, s, T, m, q?.grow ?? 1, flock, lean); }
  if (!calm.matches && !document.hidden) requestAnimationFrame(frame); else frame.off = true;
}
const wake = () => { if (frame.off) { frame.off = false; requestAnimationFrame(frame); } };
new ResizeObserver(() => { measure(); frame.once = false; wake(); }).observe(document.body);
addEventListener('resize', () => { measure(); frame.once = false; wake(); }); addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
measure(); requestAnimationFrame(frame);

// The plane is heavier, so it arrives after the words and the sky.
document.fonts.load('700 20px "Familjen Grotesk"').catch(() => {}).then(() => import('./plane.js?v=1')).then(m => { plane = m.makePlane(hold); plane.size(W, H); frame.once = false; wake(); hold.parentElement.classList.add('in'); }).catch(e => console.warn('No 3D plane here:', e));

// A jump from the menu: the words fade out, the flight carries on to the new place, and the words come back when it is there.
let trip = 0;
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || !sky || calm.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const to = $(a.getAttribute('href')); if (!to) return;
  const top = to === main ? 0 : to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0); if (Math.abs(top - scrollY) < H * 1.4) { ride = null; return; }
  e.preventDefault(); ride = null; const mine = ++trip; main.classList.add('trip');
  setTimeout(() => { if (mine !== trip) return; scrollTo({ top, behavior: 'instant' }); history.pushState(null, '', a.getAttribute('href')); to.tabIndex = -1; to.focus({ preventScroll: true });
    const t0 = performance.now(), back = () => { if (mine !== trip) return; const t = performance.now() - t0; if (t > 2600 || t > 260 && Math.abs(at1.v) < 1.6) main.classList.remove('trip'); else setTimeout(back, 40); }; setTimeout(back, 60); }, 220);
});

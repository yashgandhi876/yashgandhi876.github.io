/* Draws the three explainer videos on a canvas. draw(id, t) paints second t. Used by render.mjs. */
const W = 1280, H = 720;
const C = { bg: '#0f1b28', panel: '#1a2a3b', line: '#33485d', text: '#eef4fa', soft: '#a5b6c7', you: '#ff7fa8', ai: '#62b0f7', ok: '#57d6a0', bad: '#ff8a75', old: '#e3b565' };
const cv = document.querySelector('canvas'), g = cv.getContext('2d');
cv.width = W * 1.5; cv.height = H * 1.5;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const at = (t, from, len = .6) => ease((t - from) / len);           // 0 to 1, starting at `from`
const mix = (a, b, k) => a + (b - a) * k;
const alpha = (a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; fn(); g.restore(); };

function text(s, x, y, size = 34, color = C.text, { align = 'left', font = 'Inter', weight = 500 } = {}) {
  g.font = `${weight} ${size}px "${font}"`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
const code = (s, x, y, color = C.text, size = 28) => text(s, x, y, size, color, { font: 'JetBrains Mono', weight: 400 });
function box(x, y, w, h, fill, stroke, r = 16) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); }
}
function caption(cues, t) {
  let i = 0; cues.forEach((c, k) => { if (t >= c[0]) i = k; });
  /* one line, or two lines of about the same length */
  const all = cues[i][1], wide = l => { g.font = '500 35px "Inter"'; return g.measureText(l).width; };
  let lines = [all];
  if (wide(all) > 1130) { const w = all.split(' '), cut = w.map((_, k) => [w.slice(0, k).join(' '), w.slice(k).join(' ')]).slice(1); lines = cut.sort((x, y) => Math.max(...x.map(wide)) - Math.max(...y.map(wide)))[0]; }
  alpha(at(t, cues[i][0], .35), () => lines.forEach((l, k) => text(l, W / 2, 640 + (k - (lines.length - 1) / 2) * 46, 35, C.text, { align: 'center' })));
}
function clock(label, value, color, x, y) { text(label, x, y, 28, C.soft); text(value, x, y + 48, 48, color, { font: 'Space Grotesk', weight: 700 }); }

/* ---------- 1. the circle ---------- */
const R = 165, CX = 430, CY = 300, NODES = { look: -90, act: 30, check: 150 };
const spot = deg => [CX + R * Math.cos(deg * Math.PI / 180), CY + R * Math.sin(deg * Math.PI / 180)];
/* where the dot is: [second, degrees] */
const PATH = [[10, -90], [15.4, -90], [16.4, 30], [20.6, 30], [21.8, 150], [32, 150], [34, 150], [34.8, 270], [35.4, 270], [36.2, 390], [36.8, 390], [37.6, 510], [44, 510]];
function dotAt(t) { for (let i = 1; i < PATH.length; i++) if (t < PATH[i][0]) return mix(PATH[i - 1][1], PATH[i][1], ease((t - PATH[i - 1][0]) / (PATH[i][0] - PATH[i - 1][0]))); return 510; }
function loop(t) {
  const hasCheck = t >= 32;
  g.strokeStyle = C.line; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.arc(CX, CY, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * at(t, .3, 2.4)); g.stroke();
  const deg = dotAt(t), active = t < 10 ? '' : Object.keys(NODES).find(k => Math.abs(((deg - NODES[k]) % 360 + 540) % 360 - 180) > 179.5 || Math.abs((deg - NODES[k]) % 360) < 2);
  for (const [i, k] of ['look', 'act', 'check'].entries()) alpha(at(t, 1 + i * .6), () => {
    const [x, y] = spot(NODES[k]), missing = k === 'check' && !hasCheck && t > 21, on = active === k && !missing;
    g.setLineDash(missing ? [10, 10] : []);
    box(x - 82, y - 38, 164, 76, on ? (k === 'check' ? C.ok : C.ai) : C.panel, missing ? C.bad : on ? null : C.line, 38);
    g.setLineDash([]);
    text(k[0].toUpperCase() + k.slice(1), x, y + 2, 34, on ? C.bg : missing ? C.bad : C.text, { align: 'center', weight: 600 });
  });
  if (t > 10 && !(t > 21.8 && t < 32) && !active) { const [x, y] = spot(deg); g.beginPath(); g.arc(x, y, 17, 0, 7); g.fillStyle = C.ai; g.fill(); }
  alpha(at(t, 4), () => {
    const y = mix(40, 0, at(t, 4));
    box(40, 40 + y, 190, 150, null, C.you); text('Goal', 62, 72 + y, 28, C.you, { weight: 600 });
    ['Login must', 'work after', 'a break'].forEach((l, i) => text(l, 62, 106 + i * 31 + y, 27));
  });
  /* the panel on the right shows what happens */
  const X = 740, panel = (from, to, fn) => alpha(Math.min(at(t, from), 1 - at(t, to - .35, .35)), fn);
  const frame = (title, color = C.soft) => { box(X, 120, 480, 340, C.panel, C.line); text(title, X + 32, 162, 28, color, { weight: 600 }); };
  panel(10.4, 16, () => { frame('It reads'); [['login.ts', 0], ['session.ts', .9], ['error.log', 1.8]].forEach(([f, d], i) => alpha(at(t, 11 + d), () => code(f, X + 32, 225 + i * 50, C.ai))); alpha(at(t, 13.8), () => code('“token expired”', X + 32, 400, C.bad)); });
  panel(16.6, 21, () => { frame('It changes session.ts'); alpha(at(t, 17.2), () => { box(X + 24, 215, 432, 56, 'rgba(255,138,117,.16)', null, 8); code('- if (age > 30)', X + 40, 244, C.bad); }); alpha(at(t, 18.4), () => { box(X + 24, 285, 432, 56, 'rgba(87,214,160,.16)', null, 8); code('+ if (age > limit)', X + 40, 314, C.ok); }); });
  panel(21.6, 27, () => { frame('No check'); text('“Done!”', X + 240, 285, 72, C.text, { align: 'center', font: 'Space Grotesk', weight: 700 }); alpha(at(t, 24), () => text('It looks finished.', X + 240, 365, 32, C.soft, { align: 'center' })); });
  panel(27, 32, () => { frame('You', C.you); text('Still broken.', X + 32, 235, 44, C.bad, { weight: 600 }); alpha(at(t, 28.4), () => clock('Your time', `${Math.round(20 * at(t, 28.4, 2.4))} minutes`, C.you, X + 32, 325)); });
  panel(32.4, 35.1, () => { frame('It runs the test'); code('npm test', X + 32, 225); alpha(at(t, 33.1), () => code('✗ 1 failed', X + 32, 285, C.bad, 36)); });
  panel(35.1, 37.6, () => { frame('It goes round again'); alpha(at(t, 35.3), () => code('reads the error', X + 32, 225, C.ai)); alpha(at(t, 36.2), () => code('fixes one more line', X + 32, 285, C.ok)); });
  alpha(at(t, 37.8), () => { frame('It runs the test'); code('npm test', X + 32, 225); alpha(at(t, 38.3), () => code('✓ 12 passed', X + 32, 280, C.ok, 36)); alpha(at(t, 40), () => clock('Your time', '2 minutes', C.you, X + 32, 355)); });
}

/* ---------- 2. the desk ---------- */
const PAPERS = []; // [job, second it lands]
for (let i = 0; i < 8; i++) PAPERS.push([0, 4.5 + i * .55]);
for (let i = 0; i < 8; i++) PAPERS.push([1, 16.4 + i * .55]);
for (let i = 0; i < 8; i++) PAPERS.push([2, 23.3 + i * .45]);
function desk(t) {
  const X = 60, Y = 60, w = 820, h = 480, cleared = at(t, 30, 1), color = [C.ai, C.old, C.ok];
  box(X, Y, w, h, '#16283a', C.line, 22);
  let count = 0;
  g.save(); g.beginPath(); g.roundRect(X, Y, w, h, 22); g.clip();
  PAPERS.forEach(([job, s], i) => {
    const k = at(t, s, .5); if (!k) return;
    count += t > 30.6 ? 0 : 1;
    const col = i % 8, r = Math.floor(i / 8), px = X + 34 + col * 95, py = Y + 32 + r * 146;
    alpha(k * (1 - cleared), () => { g.translate(px + 40 + cleared * 300, py + 60 - (1 - k) * 60); g.rotate(((i * 37) % 11 - 5) / 90); const dim = t > 23.2 && t < 30 && job < 2 ? .38 : 1; g.globalAlpha *= dim; box(-40, -58, 80, 116, '#f4f7fa', null, 6); g.fillStyle = color[job]; g.fillRect(-40, -58, 80, 16); g.fillStyle = '#b9c6d3'; for (let l = 0; l < 5; l++) g.fillRect(-28, -28 + l * 16, 56 - (l * 17 + i * 5) % 22, 6); });
  });
  g.restore();
  /* the instruction file is always there at the end */
  alpha(at(t, 35.2), () => { box(X + 40, Y + 40, 300, 170, '#f4f7fa', null, 10); g.fillStyle = C.you; g.fillRect(X + 40, Y + 40, 300, 22); text('AGENTS.md', X + 62, Y + 98, 32, '#15202b', { weight: 600 }); text('What must stay', X + 62, Y + 145, 28, '#54616f'); });
  alpha(at(t, 38), () => { for (let i = 0; i < 3; i++) { const px = X + 390 + i * 110; box(px, Y + 60, 86, 124, '#f4f7fa', null, 6); g.fillStyle = C.ai; g.fillRect(px, Y + 60, 86, 16); } });
  /* the reading beam: once per message */
  const msgs = [10.4, 12, 13.6, 20.8, 22, 27, 28.2, 40];
  for (const s of msgs) { const k = (t - s) / 1.1; if (k > 0 && k < 1) { const bx = X + k * w; const gr = g.createLinearGradient(bx - 130, 0, bx, 0); gr.addColorStop(0, 'rgba(98,176,247,0)'); gr.addColorStop(1, 'rgba(98,176,247,.5)'); g.save(); g.beginPath(); g.roundRect(X, Y, w, h, 22); g.clip(); g.fillStyle = gr; g.fillRect(bx - 130, Y, 130, h); g.fillStyle = C.ai; g.fillRect(bx - 3, Y, 5, h); g.restore(); } }
  const RX = 930, shown = t > 38 ? 4 : t > 35.2 ? 1 : count;
  alpha(at(t, 4), () => { clock('Papers on the desk', String(shown), C.text, RX, 90); });
  alpha(at(t, 10), () => clock('Read again each time', String(shown), shown > 8 ? C.bad : C.ai, RX, 210));
  const job = t < 16 ? 1 : t < 23 ? 2 : t < 35 ? 3 : 4;
  alpha(at(t, 16), () => clock('Useful for this job', t > 30.6 ? (t > 35.2 ? 'All of it' : 'Clean') : `${PAPERS.filter(([j, s]) => j === job - 1 && t > s).length} of ${count}`, t > 30.6 ? C.ok : C.old, RX, 330));
  alpha(Math.min(at(t, 29), 1 - at(t, 34.5)), () => { box(RX - 4, 440, 210, 76, C.ok, null, 14); code('/clear', RX + 40, 480, C.bg, 34); });
}

/* ---------- 3. lanes ---------- */
function bars(list, x, y, scale, laneH, until, laneOf) {
  for (const j of list) { const ly = y + laneOf(j) * (laneH + 12); for (const [a, b, col] of [[j.s, j.g, C.you], [j.g, j.r, C.ai], [j.r, j.c, null], [j.c, j.e, C.you]]) { const to = Math.min(b, until); if (to <= a) continue; const px = x + a * scale, w = (to - a) * scale; if (col) { g.globalAlpha = col === C.ai ? .55 : 1; box(px, ly, w, laneH, col, null, 5); g.globalAlpha = 1; } else { g.save(); g.beginPath(); g.rect(px, ly, w, laneH); g.clip(); g.strokeStyle = C.old; g.lineWidth = 5; for (let k = -laneH; k < w; k += 16) { g.beginPath(); g.moveTo(px + k, ly + laneH); g.lineTo(px + k + laneH, ly); g.stroke(); } g.restore(); } } }
}
const serial = [0, 1, 2].map(i => ({ i, s: i * 55, g: i * 55 + 5, r: i * 55 + 45, c: i * 55 + 45, e: i * 55 + 55 }));
const three = [0, 1, 2].map(i => ({ i, s: i * 5, g: i * 5 + 5, r: i * 5 + 45, c: 45 + i * 10, e: 55 + i * 10 }));
const many = [0, 1, 2, 3, 4, 5].map(i => ({ i, s: i * 5, g: i * 5 + 5, r: i * 5 + 45, c: 45 + i * 20, e: 65 + i * 20 }));
const hm = m => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
function lanes(t) {
  const X = 60, scale = 5.4;
  const key = () => { [['You', C.you], ['The AI works', C.ai], ['Waits for you', C.old]].forEach(([l, c], i) => { if (i === 2 && t < 20.5) return; const kx = X + [0, 140, 395][i]; g.fillStyle = c; g.fillRect(kx, 545, 26, 26); text(l, kx + 38, 559, 28, C.soft); }); };
  key();
  alpha(1 - at(t, 28.6, .5), () => {
    const u = clamp((t - 1.5) / 10.5) * 165;
    text('One at a time', X, 70, 38, C.text, { font: 'Space Grotesk', weight: 600 });
    bars(serial, X, 104, scale, 58, u, () => 0);
    if (u > 0) text(hm(u), X + 165 * scale + 40, 134, 44, u >= 165 ? C.text : C.soft, { font: 'Space Grotesk', weight: 700 });
    alpha(at(t, 7), () => text('Most of this is waiting.', X, 200, 30, C.soft));
    alpha(at(t, 14), () => {
      const v = clamp((t - 15) / 8) * 75;
      text('Side by side', X, 275, 38, C.text, { font: 'Space Grotesk', weight: 600 });
      bars(three, X, 310, scale, 50, v, j => j.i);
      if (v > 0) text(hm(v), X + 165 * scale + 40, 390, 44, v >= 75 ? C.ok : C.soft, { font: 'Space Grotesk', weight: 700 });
    });
  });
  alpha(at(t, 29.2), () => {
    const v = clamp((t - 29.5) / 5) * 165;
    text('Six jobs at once, and slow checking', X, 70, 38, C.text, { font: 'Space Grotesk', weight: 600 });
    bars(many, X, 110, scale, 48, v, j => j.i);
    if (v > 0) text(hm(v), X + 165 * scale + 40, 134, 44, C.old, { font: 'Space Grotesk', weight: 700 });
  });
}

const scenes = { loop, desk, lanes };
window.draw = (id, t, cues) => { g.setTransform(1.5, 0, 0, 1.5, 0, 0); g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.save(); scenes[id](t); g.restore(); if (cues) caption(cues, t); };

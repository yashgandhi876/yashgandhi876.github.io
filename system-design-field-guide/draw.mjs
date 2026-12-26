/* Drawings from text. Each one is made twice: left to right for a wide screen, top to bottom for a phone.

```sys caption | what a blind reader should hear
lb 1,0 edge Load balancer / spreads requests      id column,row kind Name / small text
order 0,0 class Order | id, items | total(), pay()   a class: fields, then methods
user > lb : HTTPS      arrow with a label. ~> dashed (later, not waited for). <> both ways
A extends B    A implements B    A owns B    A has B    A uses B    A knows B
```
Kinds: client, edge, app, store, queue, out, class, iface.

```seq caption | alt
who: Rhea | Booking | Payment
Rhea > Booking : hold seat 7
Booking ~> Rhea : ok, 5 minutes
note: text over the whole width */
import { esc } from '../guide-kit/kit.mjs';

const wrap = (t, max) => { const out = ['']; for (const w of t.split(' ')) { const l = out.at(-1); if (l && (l + ' ' + w).length > max) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; };
const REL = { extends: ['', 'tri'], implements: ['dash', 'tri'], owns: ['', '', 'dia'], has: ['', '', 'odia'], uses: ['dash', 'arr'], knows: ['', 'arr'] };
const figure = (caption, alt, wide, tall) => `<figure class="fig sysfig"><div role="img" aria-label="${esc(alt)}"><div class="onwide">${wide}</div><div class="onphone">${tall}</div></div><figcaption>${esc(caption)}</figcaption></figure>`;
const cap = (b, file) => { const [a, alt] = b.label.split(' | '); if (!alt) throw new Error(`${file}: a drawing needs "caption | alt": ${b.label}`); return [a, alt]; };

let serial = 0;
const marks = k => `<defs><marker id="arr${k}" class="m-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker><marker id="tri${k}" class="m-tri" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="13" markerHeight="13" orient="auto"><path d="M1 1L13 7L1 13z"/></marker><marker id="dia${k}" class="m-dia" viewBox="0 0 18 10" refX="1" refY="5" markerWidth="16" markerHeight="10" orient="auto"><path d="M1 5L9 1L17 5L9 9z"/></marker><marker id="odia${k}" class="m-tri" viewBox="0 0 18 10" refX="1" refY="5" markerWidth="16" markerHeight="10" orient="auto"><path d="M1 5L9 1L17 5L9 9z"/></marker></defs>`;

function layout(nodes, edges, tall, file) {
  const N = {}, W = tall ? 104 : 122, k = ++serial;
  for (const n of nodes) {
    const cls = n.kind === 'class' || n.kind === 'iface', o = N[n.id] = { ...n, cls, M: n.col, C: n.row };
    if (cls) { o.lines = [...n.f, null, ...n.m]; o.w = Math.max(n.name.length * 7.6 + 24, ...o.lines.filter(Boolean).map(l => l.length * 6.35 + 20), 92); o.h = 30 + (n.kind === 'iface' ? 13 : 0) + (n.f.length ? n.f.length * 16 + 9 : 0) + (n.m.length ? n.m.length * 16 + 9 : 0); }
    else { o.nm = wrap(n.name, tall ? 13 : 15); o.sb = n.sub ? wrap(n.sub, tall ? 16 : 19) : []; o.w = W; o.h = 18 + o.nm.length * 16 + o.sb.length * 14; }
  }
  const L = Object.values(N), cols = Math.max(...L.map(n => n.M)) + 1, rows = Math.max(...L.map(n => n.C)) + 1, X = [], Y = [];
  const main = tall ? 'h' : 'w', cross = tall ? 'w' : 'h';
  /* gaps on the main axis have to hold the labels */
  const gap = Array.from({ length: cols }, (_, i) => { const ls = edges.filter(e => e.t && Math.min(N[e.a].M, N[e.b].M) === i && N[e.a].M !== N[e.b].M); return tall ? (ls.length ? 46 : 34) : Math.max(L.some(n => n.cls) ? 54 : 40, ...ls.map(e => Math.max(...wrap(e.t, 13).map(x => x.length)) * 6.5 + 26)); });
  const cg = Array.from({ length: rows }, (_, i) => edges.some(e => N[e.a].M === N[e.b].M && Math.min(N[e.a].C, N[e.b].C) === i) ? (tall ? Math.max(26, ...edges.filter(e => e.t && N[e.a].M === N[e.b].M && Math.min(N[e.a].C, N[e.b].C) === i).map(e => Math.max(...wrap(e.t, 7).map(x => x.length)) * 6.3 + 12)) : 44) : tall ? 14 : 20);
  let p = 8; for (let i = 0; i < cols; i++) { const s = Math.max(0, ...L.filter(n => n.M === i).map(n => n[main])); X[i] = [p, s]; p += s + gap[i]; } const mainLen = p - gap[cols - 1] + 8;
  p = 8; for (let i = 0; i < rows; i++) { const s = Math.max(0, ...L.filter(n => n.C === i).map(n => n[cross])); Y[i] = [p, s]; p += s + cg[i]; } const crossLen = p - cg[rows - 1] + 8;
  let width = tall ? crossLen : mainLen, height = tall ? mainLen : crossLen;
  for (const n of L) { const a = X[n.M][0] + (X[n.M][1] - n[main]) / 2, c = Y[n.C][0] + (Y[n.C][1] - n[cross]) / 2; [n.x, n.y] = tall ? [c, a] : [a, c]; }
  if (width > (tall ? 395 : 860)) throw new Error(`${file}: drawing is ${Math.round(width)} wide ${tall ? 'on a phone' : ''}`);
  const labels = [], lines = edges.map(e => {
    const a = N[e.a], b = N[e.b]; if (!a || !b) throw new Error(`${file}: unknown ${e.a} or ${e.b}`);
    const alongMain = a.M !== b.M, hor = alongMain !== tall, f = alongMain ? Math.sign(b.M - a.M) : Math.sign(b.C - a.C), cx = n => n.x + n.w / 2, cy = n => n.y + n.h / 2;
    const s = hor ? [f > 0 ? a.x + a.w : a.x, cy(a)] : [cx(a), f > 0 ? a.y + a.h : a.y], t = hor ? [f > 0 ? b.x : b.x + b.w, cy(b)] : [cx(b), f > 0 ? b.y : b.y + b.h];
    /* the curve bends inside the gap next to the target */
    const d = hor ? Math.abs(t[0] - s[0]) / 2 : Math.abs(t[1] - s[1]) / 2, c1 = hor ? [s[0] + f * d, s[1]] : [s[0], s[1] + f * d], c2 = hor ? [t[0] - f * d, t[1]] : [t[0], t[1] - f * d];
    const at = u => [0, 1].map(i => (1 - u) ** 3 * s[i] + 3 * (1 - u) ** 2 * u * c1[i] + 3 * (1 - u) * u * u * c2[i] + u ** 3 * t[i]);
    for (let u = .04; u < .97; u += .04) { const q = at(u); for (const n of L) if (n !== a && n !== b && q[0] > n.x - 2 && q[0] < n.x + n.w + 2 && q[1] > n.y - 2 && q[1] < n.y + n.h + 2) throw new Error(`${file}: ${e.a} to ${e.b} runs through ${n.id}${tall ? ' on a phone' : ''}`); }
    if (e.t) { const w = wrap(e.t, tall && hor ? 7 : 13), lw = Math.max(...w.map(x => x.length)) * 6.3 + 6, lh = w.length * 13 + 2, straight = Math.abs(hor ? s[1] - t[1] : s[0] - t[0]) < 6; let best;
      for (const u of [.5, .4, .6, .3, .7, .2, .8]) { const q = at(u); for (const [ox, oy] of hor ? (straight ? [[0, -lh / 2 - 5], [0, lh / 2 + 6], [0, 0]] : [[0, 0], [0, -lh / 2 - 6], [0, lh / 2 + 6]]) : (straight ? [[lw / 2 + 5, 0], [-lw / 2 - 5, 0], [0, 0]] : [[0, 0], [lw / 2 + 5, 0], [-lw / 2 - 5, 0]])) { const r = [q[0] + ox - lw / 2, q[1] + oy - lh / 2, lw, lh], hit = o => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1]; if (r[0] < 0 || r[0] + lw > (tall ? 395 : 860) || r[1] < 0 || r[1] + lh > height) continue; if (labels.some(o => hit(o.r)) || L.some(n => hit([n.x, n.y, n.w, n.h]))) continue; best = { r, w }; break; } if (best) break; }
      if (!best) throw new Error(`${file}: no room for the label "${e.t}"${tall ? ' on a phone' : ''}`); width = Math.max(width, best.r[0] + lw + 4); labels.push(best); }
    const [cls, end, begin] = e.rel ? REL[e.rel] : [e.dash ? 'dash' : '', 'arr', e.both ? 'arr' : ''];
    return `<path class="ln ${cls}" d="M${[s, c1, c2, t].map((q, i) => (i === 1 ? 'C' : '') + q.map(v => +v.toFixed(1)).join(' ')).join(' ')}"${end ? ` marker-end="url(#${end}${k})"` : ''}${begin ? ` marker-start="url(#${begin}${k})"` : ''}/>`;
  });
  const txt = (x, y, t, c, a = 'middle') => `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" class="${c}" text-anchor="${a}">${esc(t)}</text>`;
  const boxes = L.map(n => {
    const mid = n.x + n.w / 2; let y = n.y, o = `<rect class="nd k-${n.kind}" x="${+n.x.toFixed(1)}" y="${+n.y.toFixed(1)}" width="${+n.w.toFixed(1)}" height="${n.h}" rx="${n.cls ? 6 : n.kind === 'store' ? 16 : 10}"/>`;
    if (n.cls) { if (n.kind === 'iface') { o += txt(mid, y + 14, '«interface»', 'sb'); y += 13; } o += txt(mid, y + 20, n.name, 'nm'); y += 30; for (const g of [n.f, n.m]) if (g.length) { o += `<path class="ru" d="M${n.x.toFixed(1)} ${y}h${n.w.toFixed(1)}"/>`; g.forEach((l, i) => { o += txt(n.x + 10, y + 17 + i * 16, l, 'mn', 'start'); }); y += g.length * 16 + 9; } return o; }
    y += 21; for (const l of n.nm) { o += txt(mid, y, l, 'nm'); y += 16; } y -= 1; for (const l of n.sb) { o += txt(mid, y, l, 'sb'); y += 14; } return o;
  });
  return `<svg viewBox="0 0 ${Math.ceil(width)} ${Math.ceil(height)}" style="max-width:${Math.ceil(width * (tall ? 1.05 : 1))}px" aria-hidden="true">${marks(k)}${lines.join('')}${boxes.join('')}${labels.map(({ r, w }) => `<rect class="lb" x="${r[0].toFixed(1)}" y="${r[1].toFixed(1)}" width="${r[2].toFixed(1)}" height="${r[3]}" rx="4"/>${w.map((x, i) => txt(r[0] + r[2] / 2, r[1] + 11 + i * 13, x, 'lt')).join('')}`).join('')}</svg>`;
}

export function system(b, file) {
  const nodes = [], edges = [];
  for (const l of b.text.split('\n').filter(Boolean)) {
    let m;
    if ((m = /^(\w+) (\d),(\d) (class|iface) (.+)$/.exec(l))) { const [name, f = '', g = ''] = m[5].split('|').map(s => s.trim()), cut = s => s ? s.split(/, (?![^(]*\))/) : []; nodes.push({ id: m[1], col: +m[2], row: +m[3], kind: m[4], name, f: cut(f), m: cut(g) }); }
    else if ((m = /^(\w+) (\d),(\d) (client|edge|app|store|queue|out) (.+?)(?: \/ (.+))?$/.exec(l))) nodes.push({ id: m[1], col: +m[2], row: +m[3], kind: m[4], name: m[5], sub: m[6] });
    else if ((m = /^(\w+) (>|~>|<>|extends|implements|owns|has|uses|knows) (\w+)(?: : (.+))?$/.exec(l))) edges.push({ a: m[1], b: m[3], t: m[4], rel: REL[m[2]] && m[2], dash: m[2] === '~>', both: m[2] === '<>' });
    else throw new Error(`${file}: drawing line ${l}`);
  }
  return figure(...cap(b, file), layout(nodes, edges, false, file), layout(nodes, edges, true, file));
}

export function sequence(b, file) {
  const L = b.text.split('\n'), who = L.shift().replace(/^who: /, '').split(' | '), steps = L.map(l => { let m; if ((m = /^note: (.+)$/.exec(l))) return { note: m[1] }; if (!(m = /^(.+?) (~>|>) (.+?) : (.+)$/.exec(l)) || !who.includes(m[1]) || !who.includes(m[3])) throw new Error(`${file}: sequence line ${l}`); return { a: who.indexOf(m[1]), b: who.indexOf(m[3]), dash: m[2] === '~>', t: m[4] }; });
  const draw = (lane, side) => { const k = ++serial, W = lane * who.length, x = i => lane * (i + .5); let y = 58, o = ''; const size = lane < 130 ? 5.7 : 6.4;
    for (const s of steps) {
      if (s.note) { const w = wrap(s.note, (W - 30) / size | 0), h = w.length * 14 + 10; o += `<rect class="nt" x="8" y="${y - 6}" width="${W - 16}" height="${h}" rx="7"/>` + w.map((t, i) => `<text class="sb dk" x="${W / 2}" y="${y + 9 + i * 14}" text-anchor="middle">${esc(t)}</text>`).join(''); y += h + 12; continue; }
      const self = s.a === s.b, span = self ? lane * .9 : Math.abs(s.a - s.b) * lane - 14, w = wrap(s.t, Math.max(9, span / size | 0)), h = w.length * 13;
      if (self) { const right = s.a === who.length - 1 ? -1 : 1; o += `<path class="ln" d="M${x(s.a)} ${y + 4}h${right * 20}v18h${right * -16}" marker-end="url(#arr${k})"/>` + w.map((t, i) => `<text class="lt" x="${x(s.a) + right * 26}" y="${y + 10 + i * 13}" text-anchor="${right > 0 ? 'start' : 'end'}">${esc(t)}</text>`).join(''); y += Math.max(36, h + 16); continue; }
      const mid = (x(s.a) + x(s.b)) / 2; o += w.map((t, i) => `<text class="lt halo" x="${mid}" y="${y + 6 + i * 13}" text-anchor="middle">${esc(t)}</text>`).join(''); y += h + 2; o += `<path class="ln ${s.dash ? 'dash' : ''}" d="M${x(s.a)} ${y}H${x(s.b) + (s.a < s.b ? -3 : 3)}" marker-end="url(#arr${k})"/>`; y += 20;
    }
    const heads = who.map((n, i) => { const w = wrap(n, lane / 7.4 | 0); return `<path class="life" d="M${x(i)} 44V${y}"/><rect class="nd k-app" x="${x(i) - lane / 2 + 5}" y="6" width="${lane - 10}" height="38" rx="8"/>${w.map((t, j) => `<text class="nm" x="${x(i)}" y="${(w.length > 1 ? 21 : 30) + j * 15}" text-anchor="middle">${esc(t)}</text>`).join('')}`; }).join('');
    return `<svg viewBox="0 0 ${W} ${y + 6}" style="max-width:${W}px" aria-hidden="true">${marks(k)}${heads}${o}</svg>`; };
  if (who.length > 4) throw new Error(file + ': at most four in a sequence');
  return figure(...cap(b, file), draw(Math.min(190, 740 / who.length)), draw(360 / who.length));
}

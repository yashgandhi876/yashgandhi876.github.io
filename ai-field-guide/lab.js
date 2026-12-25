/* The small AI in the page: a language model that counts words, a tokenizer, a map of meanings and a search in notes. Everything is computed here; nothing is sent anywhere. */
globalThis.LAB = (() => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  class Err extends Error {} const no = t => { throw new Err(t); };

  /* ---- tokens: byte pair encoding with the pieces from train.mjs. Letters it doesn't know become bytes ---- */
  const rank = new Map(PIECES.map((p, i) => [p, i])), known = /^[ A-Za-z\d\x21-\x7e]$/, te = new TextEncoder();
  const tokens = text => (text.match(/ ?[A-Za-z]+| ?\d{1,3}| ?[^\sA-Za-z\d]|\s/gu) || []).flatMap(w => { let a = [...w].flatMap(c => known.test(c) ? [c] : [...te.encode(c)].map(b => `<${b.toString(16).toUpperCase()}>`));
    if (/^ ?\d+$/.test(w) || /^ ?[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]$/.test(w)) return [w]; if (a[0] === ' ' && !/[A-Za-z]/.test(a[1] ?? '')) a.splice(0, 2, ' ' + (a[1] ?? ''));
    for (;;) { let best = Infinity, at = -1; for (let i = 0; i + 1 < a.length; i++) { const r = rank.get(a[i] + '|' + a[i + 1]); if (r < best) { best = r; at = i; } } if (at < 0) return a; a.splice(at, 2, a[at] + a[at + 1]); } });

  /* ---- the language model: how often did which word follow the last two words? ---- */
  const split = t => (t.toLowerCase().match(/[\p{L}\p{N}’'-]+|[.?!]/gu) || []);
  const chances = (text, start) => { const w = split(text), s = split(start); if (!w.length) no('The model has read nothing yet. First: learn the cat sat on the mat.');
    for (const n of [2, 1, 0]) { if (s.length < n) continue; const last = s.slice(s.length - n), c = new Map(); for (let i = n; i < w.length; i++) if (last.every((x, k) => w[i - n + k] === x)) c.set(w[i], (c.get(w[i]) || 0) + 1); if (c.size) { const sum = [...c.values()].reduce((a, b) => a + b, 0); return { used: last, list: [...c].map(([word, k]) => ({ word, k, p: k / sum })).sort((a, b) => b.p - a.p) }; } } };
  const heat = (list, T) => { if (T <= 0) return list.map((x, i) => ({ ...x, p: i ? 0 : 1 })); const max = list[0].p, q = list.map(x => Math.pow(x.p / max, 1 / T)), sum = q.reduce((a, b) => a + b, 0); return list.map((x, i) => ({ ...x, p: q[i] / sum })); };
  const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const roll = (list, r) => { for (const x of list) if ((r -= x.p) < 0) return x.word; return list.at(-1).word; };
  const write = (text, start, { words = 8, T = 0, seed = 1 } = {}) => { const s = split(start), r = dice(seed * 7919); for (let i = 0; i < words; i++) { const w = roll(heat(chances(text, s.join(' ')).list, T), r()); s.push(w); if (/^[.?!]$/.test(w)) break; } return s.join(' ').replace(/ ([.?!])/g, '$1'); };

  /* ---- meanings: a hand-made map with eight directions. Real models learn hundreds or thousands of directions by themselves ---- */
  const AXES = ['sending', 'money', 'going back', 'drink', 'sweet', 'time', 'people', 'trouble'], MAP = {};
  const put = (v, ...w) => w.forEach(x => { MAP[x] = v.split(' ').map(Number); });
  put('9 0 0 0 0 3 0 0', 'delivery', 'deliver', 'delivered', 'shipping', 'ship', 'arrive', 'arrives'); put('9 0 1 0 0 0 0 0', 'parcel', 'parcels', 'package', 'packages', 'post', 'courier'); put('0 9 0 0 0 0 0 0', 'price', 'prices', 'cost', 'costs', 'pay', 'paid', 'cheap', 'expensive', 'euros', 'rupees', 'money', 'discount'); put('0 6 8 0 0 0 0 1', 'refund', 'refunds', 'reimburse'); put('2 0 9 0 0 0 0 1', 'return', 'returns', 'returned', 'back', 'exchange'); put('0 0 0 9 0 0 0 0', 'tea', 'coffee', 'drink', 'drinks', 'chai', 'cup', 'milk', 'water', 'lemonade', 'brew'); put('0 0 0 1 9 0 0 0', 'cake', 'cakes', 'biscuit', 'biscuits', 'sugar', 'sweet', 'honey', 'chocolate'); put('0 0 0 0 0 9 0 0', 'days', 'day', 'hours', 'hour', 'minutes', 'week', 'weeks', 'when', 'long', 'soon', 'monday', 'sunday', 'open', 'closed', 'today', 'tomorrow'); put('0 0 0 0 0 0 9 0', 'customer', 'customers', 'people', 'person', 'staff', 'friend', 'friends', 'team', 'boss', 'doctor'); put('0 0 1 0 0 0 0 9', 'broken', 'damaged', 'wrong', 'problem', 'error', 'lost', 'complaint', 'angry', 'sick');
  const cos = (a, b) => { let d = 0, x = 0, y = 0; a.forEach((v, i) => { d += v * b[i]; x += v * v; y += b[i] * b[i]; }); return x && y ? d / Math.sqrt(x * y) : 0; };
  const place = text => { const v = AXES.map(() => 0); for (const w of split(text)) MAP[w]?.forEach((x, i) => { v[i] += x; }); return v; };
  const STOP = new Set('a an the is are was be to of in on at for and or not do does did can could i you we it my your our how what when where which who with from this that there if after before per by have has will take takes much many long'.split(' ')), stem = w => w.replace(/(?<=..[^s])s$/, '');
  const share = (q, t) => { const T = new Set(split(t).map(stem)); return new Set(split(q).filter(w => !STOP.has(w) && !/^[.?!]$/.test(w)).map(stem).filter(w => T.has(w))).size; };
  const search = (notes, q, by = 'meaning', top = 3) => Object.entries(notes).map(([name, text]) => ({ name, text, score: by === 'words' ? share(q, name + ' ' + text) : cos(place(q), place(name + ' ' + text)) })).filter(x => x.score > (by === 'words' ? 0 : .3)).sort((a, b) => b.score - a.score).slice(0, top);

  const RULES = 'Answer only from the notes. If they don’t say it, say that you don’t know.';
  const fresh = () => ({ text: '', window: 60, said: [], notes: {} });
  const inWindow = S => { let n = 0, i = S.said.length; while (i > 0 && n + S.said[i - 1].n <= S.window) n += S.said[--i].n; return { from: i, used: n }; };
  const parse = text => text.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').map(src => { const opt = {}, words = []; for (const w of src.split(/\s+/)) { const m = w.match(/^--([\w-]+)(?:=(.*))?$/); if (m) opt[m[1]] = m[2] ?? 'on'; else words.push(w); } const cmd = words.shift().toLowerCase(); return { src, cmd, rest: words.join(' '), opt }; });
  const pct = p => p >= .995 && p < 1 ? '99%' : Math.round(p * 100) + '%', num = (v, what, min, max) => { const n = +v; if (!(v !== '' && n >= min && n <= max)) no(`--${what} is a number from ${min} to ${max}.`); return n; };

  function machine(S = fresh()) {
    const text = (r, how) => r || no(`Write it like this: ${how}`), only = (o, L) => { for (const k in o) if (!L.includes(k)) no(`Unknown option --${k}.${L.length ? ` Possible here: ${L.map(x => '--' + x).join(', ')}.` : ''}`); };
    const C = {
      learn(r, o) { only(o, []); text(r, 'learn the cat sat on the mat.'); S.text = (S.text + ' ' + r).trim(); const w = split(S.text); return `It has read ${w.length} words now, ${new Set(w).size} different ones.`; },
      forget(r, o) { only(o, []); S.text = ''; return 'The model has forgotten everything it read.'; },
      next(r, o) { only(o, ['temperature']); text(r, 'next the cat'); const c = chances(S.text, r), L = heat(c.list, o.temperature === undefined ? 1 : num(o.temperature, 'temperature', 0, 5)); return (c.used.length ? `After “${c.used.join(' ')}” it has seen:` : 'It has never seen this. It falls back to all words:') + '\n' + L.filter(x => x.p > 0).slice(0, 5).map(x => `${pct(x.p).padStart(4)}  ${x.word}`).join('\n'); },
      write(r, o) { only(o, ['words', 'temperature', 'seed']); text(r, 'write the cat --words=6'); return write(S.text, r, { words: num(o.words ?? 8, 'words', 1, 40), T: num(o.temperature ?? 0, 'temperature', 0, 5), seed: num(o.seed ?? 1, 'seed', 0, 1e6) }); },
      tokens(r, o) { only(o, []); const t = tokens(text(r, 'tokens I love tea')); return `${t.length} token${t.length === 1 ? '' : 's'}: ${t.map(x => `[${x}]`).join('')}`; },
      window(r, o) { only(o, []); const n = +r; if (!(n >= 5 && n <= 5000)) no('The window is a number of tokens from 5 to 5000: window 40'); S.window = n; return `The model sees ${n} tokens at most.`; },
      say(r, o) { only(o, []); const n = tokens(text(r, 'say my name is Rhea')).length; S.said.push({ t: r, n }); const w = inWindow(S); return `${n} tokens. ${w.from ? `The first ${w.from === 1 ? 'message no longer fits' : `${w.from} messages no longer fit`}.` : 'Everything still fits.'}`; },
      desk(r, o) { only(o, []); if (!S.said.length) return 'The desk is empty.'; const w = inWindow(S); return S.said.map((m, i) => `${i < w.from ? '✕ gone ' : '✓ sees '} ${m.t} (${m.n})`).join('\n') + `\n${w.used} of ${S.window} tokens used.`; },
      clear(r, o) { only(o, []); S.said = []; return 'The desk is empty.'; },
      note(r, o) { only(o, []); const m = r.match(/^([\w-]+): (.+)$/) || no('Write it like this: note shipping: Parcels arrive in 3 days.'); S.notes[m[1].toLowerCase()] = m[2]; return `The note “${m[1].toLowerCase()}” is saved. There ${Object.keys(S.notes).length === 1 ? 'is 1 note' : `are ${Object.keys(S.notes).length} notes`}.`; },
      drop(r, o) { only(o, []); if (!S.notes[r]) no(`There is no note ${r}.`); delete S.notes[r]; return `The note “${r}” is gone.`; },
      near(r, o) { only(o, []); const w = text(r, 'near refund').toLowerCase(); if (!MAP[w]) no(`“${w}” is not on this small map. Try refund, parcel, tea, cake or broken.`); return Object.keys(MAP).filter(x => x !== w).map(x => [x, cos(MAP[w], MAP[x])]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x, s]) => `${s.toFixed(2)}  ${x}`).join('\n'); },
      search(r, o) { only(o, ['by', 'top']); const by = o.by ?? 'meaning'; if (!['meaning', 'words'].includes(by)) no('--by is meaning or words.'); if (!Object.keys(S.notes).length) no('There are no notes yet. First: note shipping: Parcels arrive in 3 days.'); const L = search(S.notes, text(r, 'search how long does delivery take'), by, num(o.top ?? 3, 'top', 1, 10)); return L.length ? L.map(x => `${by === 'words' ? `${x.score} shared word${x.score === 1 ? '' : 's'}` : x.score.toFixed(2)}  ${x.name}: ${x.text}`).join('\n') : 'Nothing found.'; },
      ask(r, o) { only(o, ['by', 'top']); const by = o.by ?? 'meaning'; if (!['meaning', 'words'].includes(by)) no('--by is meaning or words.'); text(r, 'ask how long does delivery take'); const L = search(S.notes, r, by, num(o.top ?? 1, 'top', 1, 10)), prompt = [RULES, ...L.map(x => `Note ${x.name}: ${x.text}`), `Question: ${r}`]; return `What the model gets (${tokens(prompt.join('\n')).length} tokens):\n${prompt.map(x => '| ' + x).join('\n')}\n${L.length ? `Answer: ${L.map(x => `${x.text} (from “${x.name}”)`).join(' ')}` : 'Answer: I don’t know. The notes don’t say it.'}`; },
    };
    return { S, exec(c) { const f = Object.hasOwn(C, c.cmd) && C[c.cmd]; try { if (!f) no(`Unknown command: ${c.cmd}. The commands are listed in chapter 1.`); return { src: c.src, cmd: c.cmd, out: f(c.rest, c.opt) }; } catch (e) { if (!(e instanceof Err)) throw e; return { src: c.src, cmd: c.cmd, err: e.message }; } } };
  }
  const run = (text, m = machine()) => ({ out: parse(text).map(c => m.exec(c)), S: m.S }), plain = r => r.err ?? r.out;
  const facts = S => [...(S.text ? [`it has read “${S.text.length > 70 ? S.text.slice(0, 67) + '…' : S.text}”`] : []), ...(S.window !== 60 ? [`the window is ${S.window} tokens`] : []), ...S.said.map(m => `“${m.t}” was said`), ...Object.entries(S.notes).map(([k, v]) => `the note ${k} says “${v}”`)];
  const grade = (text, t) => { const nl = s => (s || '').replaceAll(' ; ', '\n'), go = a => { const m = machine(); run(nl(t.given), m); const mine = run(a, m).out; return { mine, then: run(nl(t.then), m).out.map(plain), facts: facts(m.S), last: mine.length ? plain(mine.at(-1)) : '' }; }, a = go(text), b = go(t.sol), got = a.mine;
    const err = got.find(r => r.err); if (err) return { ok: false, text: `${err.src}: ${err.err}`, got }; if (!got.length) return { ok: false, text: 'Write at least one command.', got };
    if (t.state !== 'then') { const miss = b.facts.filter(x => !a.facts.includes(x)), more = a.facts.filter(x => !b.facts.includes(x)); if (miss.length || more.length) return { ok: false, text: [miss.length ? `Missing: ${miss.slice(0, 2).join('; ')}.` : '', more.length ? `Not asked for: ${more.slice(0, 2).join('; ')}.` : ''].filter(Boolean).join(' '), got }; }
    if (t.state === 'both' && a.last !== b.last) return { ok: false, text: `The last answer should be:\n${b.last}`, got };
    const j = b.then.findIndex((x, k) => x !== a.then[k]); if (j >= 0) return { ok: false, text: `Afterwards we ran “${parse(nl(t.then))[j].src}”. It should say:\n${b.then[j]}\nIt said:\n${a.then[j]}`, got };
    return { ok: true, got }; };

  const tint = text => text.split('\n').map(l => l[0] === '#' ? `<span class="c">${esc(l)}</span>` : esc(l).replace(/^(\s*)(\S+)/, '$1<span class="k">$2</span>').replace(/(--[\w-]+)/g, '<span class="a">$1</span>')).join('\n');
  const chips = t => t.map((x, i) => `<span class="tk k${i % 4}">${esc(x).replace(/^ /, '<u>·</u>')}</span>`).join('');
  const show = r => { if (r.cmd === 'tokens') { const [, a] = r.out.match(/^(\d+ tokens?): /); return `${a}<br>${chips(tokens(r.src.replace(/^\S+\s+/, '')))}`; } if (r.cmd === 'next' || r.cmd === 'near') return esc(r.out).replace(/^( *)(\d+)%( .*)$/gm, (m, s, n, w) => `<span class="pb"><i style="width:${n}%"></i><b>${n}%</b>${w}</span>`).replace(/^([01]\.\d\d)( .*)$/gm, (m, n, w) => `<span class="pb"><i style="width:${n * 100}%"></i><b>${n}</b>${w}</span>`).replace(/\n(?=<span)/g, ''); return esc(r.out); };
  const html = out => out.map(r => `<div class="kr${r.err ? ' bad' : ''}"><code>${esc(r.src)}</code><p>${r.err ? esc(r.err) : show(r)}</p></div>`).join('');
  return { run, parse, machine, grade, facts, plain, tint, html, tokens, chips, chances, heat, write, dice, roll, near: (a, b) => cos(MAP[a], MAP[b]), MAP, AXES, search, cos, place, split };
})();

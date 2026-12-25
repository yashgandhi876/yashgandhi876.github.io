/* The practice parts: two languages, Run buttons, and problems that are checked with test cases. build.mjs uses tint, printed and cases. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const KW = 'class|interface|record|enum|void|int|long|double|boolean|char|new|return|if|else|for|while|do|try|catch|finally|throw|throws|extends|implements|static|final|private|public|switch|case|default|var|null|true|false|this|super|instanceof|break|continue|let|const|function|of|in|yield|async|await|undefined|typeof';
  const RE = new RegExp(`(//[^\\n]*)|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${KW})\\b(?!:)`, 'g');
  const tint = t => { let o = '', i = 0; t = String(t); for (const m of t.matchAll(RE)) { o += esc(t.slice(i, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(t.slice(i)); };
  const printed = r => `<div class="o">${r.out ? esc(r.out.replace(/\n$/, '')) : r.err ? '' : '<span class="cnt">(prints nothing)</span>'}${r.err ? `<span class="bad">${esc(r.err)}</span>` : ''}</div>`;
  const cases = r => r.cases.length ? `<ol class="cases">${r.cases.map(c => `<li class="${c.ok ? 'y' : 'n'}"><code>${esc(c.call)}</code>${c.ok ? '' : `<dl>${c.at ? `<dt>at</dt><dd>${esc(c.at)}</dd>` : ''}<dt>should be</dt><dd>${esc(c.want)}</dd><dt>${c.err ? 'stopped' : 'was'}</dt><dd>${esc(c.err || c.got)}</dd></dl>`}${c.log ? `<p class="cnt">It printed: ${esc(c.log.slice(0, 600))}</p>` : ''}</li>`).join('')}</ol>` : '';
  globalThis.LAB = { tint, printed, cases, esc };
  if (!globalThis.KIT) return;

  const { el, btn, say, save, paint, state, $$ } = KIT, root = document.documentElement, HERE = document.currentScript.src, V = new URL(HERE).search;
  /* one worker; it is thrown away when something takes too long */
  let W, n = 0; const wait = new Map(), WAIT = 8000, SLOW = 'This runs for too long, so it was stopped. Is there a loop that never ends?';
  const ask = m => new Promise((res, rej) => {
    if (!W) { W = new Worker(new URL('worker.js' + V, HERE)); W.onmessage = ({ data }) => { wait.get(data.id)?.(data.r); wait.delete(data.id); }; W.onerror = () => { wait.forEach(f => f({ error: 'The practice part could not load. Check your connection and reload the page.', err: 'The practice part could not load.', out: '', cases: [] })); wait.clear(); W = null; }; }
    const id = ++n, t = setTimeout(() => { W?.terminate(); W = null; wait.delete(id); res({ error: SLOW, err: SLOW, out: '', cases: [] }); }, WAIT); wait.set(id, r => { clearTimeout(t); res(r); }); W.postMessage({ id, ...m });
  });

  /* ---- Java or JavaScript, for the whole guide ---- */
  const NAMES = { java: 'Java', js: 'JavaScript' }, change = []; const two = !!document.querySelector('.langbar'); /* without a language bar the guide has only Java */ let lang = two && state.text.lang === 'js' ? 'js' : 'java';
  const paintLang = () => { root.dataset.lang = lang; $$('.langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang)); change.forEach(f => f()); };
  const langs = () => { if (!two) return ''; const g = el('div', { className: 'langs' }, Object.entries(NAMES).map(([k, t]) => { const b = btn(t, () => { const y = b.getBoundingClientRect().top; lang = state.text.lang = k; save(); paintLang(); scrollBy(0, b.getBoundingClientRect().top - y); say(`Code is now in ${t}`); }); b.dataset.l = k; return b; })); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Language'); return g; };
  $$('.langbar').forEach(b => b.append(langs()));

  /* ---- an editor that keeps the indentation ---- */
  const grow = ta => { ta.rows = Math.min(30, Math.max(4, ta.value.split('\n').length)); };
  const editor = (value, label, run) => {
    const ta = el('textarea', { className: 'ed', value, spellcheck: false, autocapitalize: 'off', autocomplete: 'off', ariaLabel: label }); grow(ta); ta.addEventListener('input', () => grow(ta));
    ta.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; if (e.ctrlKey || e.metaKey) { e.preventDefault(); run(); return; } const v = ta.value, a = ta.selectionStart, line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a), ind = /^ */.exec(line)[0] + (/[{(\[]\s*$/.test(line) ? '  ' : ''); if (!ind) return; e.preventDefault(); ta.setRangeText('\n' + ind, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }); return ta;
  };

  $$('.box[data-run]').forEach(box => {
    const out = box.querySelector('.out'), pres = { java: box.querySelector('pre.java'), js: box.querySelector('pre.js') }, first = { java: pres.java.textContent, js: pres.js?.textContent }, was = out.innerHTML; let ta;
    const run = async () => { delete box.dataset.ran; const l = lang; const r = await ask({ kind: 'print', lang: l, src: ta ? ta.value : first[l] }); out.innerHTML = printed(r); say(r.err || 'Finished'); box.dataset.ran = 1; };
    const close = () => { if (!ta) return; ta.remove(); ta = null; box.classList.remove('editing'); edit.textContent = 'Edit'; out.innerHTML = was; };
    const edit = btn('Edit', () => { if (ta) return close(); ta = editor(first[lang], 'Code', run); box.classList.add('editing'); pres.java.before(ta); ta.focus(); edit.textContent = 'Undo my changes'; });
    box.querySelector('.lbl').append(el('div', { className: 'tools' }, langs(), edit, btn('Run', run, 'go'))); change.push(close);
  });

  $$('.task').forEach(t => {
    const T = JSON.parse(t.querySelector('script').textContent), id = t.id, key = () => `${id}:${lang}`, P = { fn: T.fn, cls: T.cls, ops: T.ops, tests: T.tests, any: T.any }, sol = () => lang === 'java' ? T.sol : T.js, begin = () => T.start || JUDGE.start(lang, P);
    const msg = el('div', { className: 'msg', role: 'status', hidden: true }), out = el('div', { className: 'out' }); let hint = 0;
    const tell = (text, cls = '') => { msg.hidden = false; msg.className = 'msg ' + cls; msg.textContent = text; }, mark = () => t.classList.toggle('ok', !!state.task[id]);
    const check = async () => { if (!ta.value.trim()) return tell('Write your answer first.', 'bad'); tell('Checking…'); out.replaceChildren(); const r = await ask({ kind: 'judge', lang, src: ta.value, P }); out.innerHTML = cases(r); if (r.error) return tell(r.error, 'bad'); const good = r.cases.filter(c => c.ok).length; if (!r.ok) return tell(`${good} of ${P.tests.length} tests passed. ${good ? 'Look at the first one that failed.' : 'Compare with the examples above.'}`, 'bad'); state.task[id] = 1; save(); mark(); paint(); tell(`Correct. All ${r.cases.length} tests passed. ${T.after || ''}`, 'good'); };
    const ta = editor(state.text[key()] || begin(), T.title, check); ta.addEventListener('input', () => { state.text[key()] = ta.value; save(); });
    const hints = btn('Hint', () => { tell(`Hint ${hint + 1} of ${T.hints.length}: ${T.hints[hint]}`); hint = (hint + 1) % T.hints.length; hints.textContent = hint ? 'Next hint' : 'First hint'; });
    t.append(langs(), ta, el('div', { className: 'row' }, btn('Check my answer', check, 'go'), hints, btn('Start again', () => { ta.value = begin(); delete state.text[key()]; save(); grow(ta); msg.hidden = true; out.replaceChildren(); }), btn('Show a solution', () => { tell(`${T.after || ''} Read it, close it, then type it yourself.`); out.innerHTML = `<pre tabindex="0">${tint(sol())}</pre>`; })), msg, out); mark();
    change.push(() => { ta.value = state.text[key()] || begin(); grow(ta); msg.hidden = true; out.replaceChildren(); });
  });
  paintLang();
})();

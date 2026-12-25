/* Run buttons and tasks. A guide calls
   KIT.practice({ label, tint(text), html(results), run(text), grade(text, task), placeholder(task) }); run and grade may be async.
   A guide whose code draws something gives mount(box, text) in place of run, and grade(text, task, box). */
KIT.practice = P => {
  const { el, btn, say, save, paint, state, $$ } = KIT, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const grow = ta => { ta.rows = Math.min(24, Math.max(3, ta.value.split('\n').length)); };
  const keys = (ta, run) => { ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } }); ta.addEventListener('input', () => grow(ta)); };
  const editor = (value, label) => { const ta = el('textarea', { className: 'ed', value, spellcheck: false, autocapitalize: 'off', autocomplete: 'off', ariaLabel: label }); grow(ta); return ta; };

  $$('.box[data-run]').forEach(box => {
    const pre = box.querySelector('pre'), out = box.querySelector('.out'), first = pre.textContent; let ta;
    const run = async () => { delete box.dataset.ran; out.innerHTML = '<p class="cnt">Running…</p>'; try { if (P.mount) await P.mount(out, ta ? ta.value : first); else out.innerHTML = P.html(await P.run(ta ? ta.value : first)) || '<p class="cnt">Done.</p>'; say('Finished'); } catch (e) { out.innerHTML = `<p class="msg bad">${esc(e.message)}</p>`; say(e.message); } box.dataset.ran = 1; };
    const edit = btn('Edit', () => { if (ta) { ta.replaceWith(pre); ta = null; edit.textContent = 'Edit'; run(); return; } ta = editor(first, P.label); keys(ta, run); pre.replaceWith(ta); ta.focus(); edit.textContent = 'Undo my changes'; });
    box.querySelector('.lbl').append(el('div', { className: 'tools' }, edit, btn('Run', run, 'go')));
  });

  $$('.task').forEach(t => {
    const T = JSON.parse(t.querySelector('script').textContent), id = t.id, ta = editor(state.text[id] || T.start || '', T.q.replace(/`/g, '')), msg = el('div', { className: 'msg', role: 'status', hidden: true }), out = el('div', { className: 'out' });
    ta.placeholder = P.placeholder(T); ta.addEventListener('input', () => { state.text[id] = ta.value; save(); });
    const tell = (text, cls = '') => { msg.hidden = false; msg.className = 'msg ' + cls; msg.textContent = text; };
    const mark = () => t.classList.toggle('ok', !!state.task[id]);
    const check = async () => { if (!ta.value.trim()) return tell('Write your answer first.', 'bad'); tell('Checking…'); out.replaceChildren(); try { const r = await P.grade(ta.value, T, out); if (r.got) out.innerHTML = P.html([r.got]); if (r.ok) { state.task[id] = 1; save(); mark(); paint(); tell('Correct. ' + (T.after || ''), 'good'); } else tell(r.text, 'bad'); } catch (e) { tell(e.message, 'bad'); } };
    keys(ta, check);
    t.append(ta, el('div', { className: 'row' }, btn('Check my answer', check, 'go'), T.hint ? btn('Hint', () => tell(T.hint)) : null, T.start ? btn('Start again', () => { ta.value = T.start; delete state.text[id]; save(); grow(ta); }) : null, btn('Show a solution', () => { tell('One way to write it. Read it, then type it yourself.'); out.innerHTML = `<pre>${P.tint(T.sol)}</pre>`; })), msg, out); mark();
  });

  /* the practice data, one tap away on every chapter */
  const dlg = document.getElementById('tables'); if (dlg) { $$('[data-tables]').forEach(b => { b.onclick = () => dlg.showModal(); }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
};
/* loads a big file only when it is needed */
KIT.load = src => new Promise((res, rej) => document.head.append(KIT.el('script', { src, onload: res, onerror: () => rej(new Error('A file could not load. Check your connection and reload the page.')) })));

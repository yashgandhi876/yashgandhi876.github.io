/* Run buttons and tasks. The database file (1.3 MB) loads on the first run. */
(() => {
  const { el, btn, say, save, paint, state, $$ } = KIT, Q = SQLG;
  const db = () => Q.boot(() => new Promise((res, rej) => document.head.append(el('script', { src: 'sql-asm.js', onload: res, onerror: () => rej(new Error('The database file could not load. Check your connection and reload the page.')) }))).then(() => window.initSqlJs()));
  const go = async sql => { const d = Q.open(await db()); try { return Q.run(d, sql); } finally { d.close(); } };
  const grow = ta => { ta.rows = Math.min(24, Math.max(3, ta.value.split('\n').length)); };
  const keys = (ta, run) => { ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } }); ta.addEventListener('input', () => grow(ta)); };
  const editor = (value, label) => { const ta = el('textarea', { className: 'ed', value, spellcheck: false, autocapitalize: 'off', autocomplete: 'off', ariaLabel: label }); grow(ta); return ta; };

  $$('.box[data-run]').forEach(box => {
    const pre = box.querySelector('pre'), out = box.querySelector('.out'), first = pre.textContent; let ta;
    const run = async () => { out.innerHTML = '<p class="cnt">Running…</p>'; try { const r = await go(ta ? ta.value : first); out.innerHTML = Q.html(r) || '<p class="cnt">Done.</p>'; say('Finished'); } catch (e) { out.innerHTML = `<p class="msg bad">${Q.esc(e.message)}</p>`; say(e.message); } };
    const edit = btn('Edit', () => { if (ta) { ta.replaceWith(pre); ta = null; edit.textContent = 'Edit'; run(); return; } ta = editor(first, 'SQL'); keys(ta, run); pre.replaceWith(ta); ta.focus(); edit.textContent = 'Undo my changes'; });
    box.querySelector('.lbl').append(el('div', { className: 'tools' }, edit, btn('Run', run, 'go')));
  });

  $$('.task').forEach(t => {
    const T = JSON.parse(t.querySelector('script').textContent), id = t.id, ta = editor(state.text[id] || '', T.q.replace(/`/g, '')), msg = el('div', { className: 'msg', role: 'status', hidden: true }), out = el('div', { className: 'out' });
    ta.placeholder = T.state ? 'Write your statement here' : 'SELECT …'; ta.addEventListener('input', () => { state.text[id] = ta.value; save(); });
    const tell = (text, cls = '') => { msg.hidden = false; msg.className = 'msg ' + cls; msg.textContent = text; };
    const mark = () => t.classList.toggle('ok', !!state.task[id]);
    const check = async () => { if (!ta.value.trim()) return tell('Write your answer first.', 'bad'); tell('Checking…'); out.replaceChildren(); try { const r = Q.grade(await db(), ta.value, T); if (r.got) out.innerHTML = Q.html([r.got]); if (r.ok) { state.task[id] = 1; save(); mark(); paint(); tell('Correct. ' + (T.after || ''), 'good'); } else tell(r.text, 'bad'); } catch (e) { tell(e.message, 'bad'); } };
    keys(ta, check);
    t.append(ta, el('div', { className: 'row' }, btn('Check my answer', check, 'go'), T.hint ? btn('Hint', () => tell(T.hint)) : null, btn('Show a solution', () => { tell('One way to write it. Read it, then type it yourself.'); out.innerHTML = `<pre>${Q.tint(T.sol)}</pre>`; })), msg, out); mark();
  });

  /* the tables, one tap away on every chapter */
  const dlg = document.getElementById('tables'); if (dlg) { $$('[data-tables]').forEach(b => { b.onclick = () => dlg.showModal(); }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
})();

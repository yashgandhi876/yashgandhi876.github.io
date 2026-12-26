/* Exercises that are not code: sort into boxes, guess a number, put steps in order. The Java tasks come from ../guide-kit/java/lab.js. */
(() => {
  const near = (v, T) => v >= T.answer / T.within && v <= T.answer * T.within;
  /* "1.5k", "2 million", "1,200" → number */
  const read = s => { const m = /^\s*([\d.,]+)\s*(k|m|b|thousand|million|billion|lakh|crore)?\s*$/i.exec(s); if (!m) return NaN; return +m[1].replace(/,/g, '') * ({ k: 1e3, thousand: 1e3, lakh: 1e5, m: 1e6, million: 1e6, crore: 1e7, b: 1e9, billion: 1e9 }[(m[2] || '').toLowerCase()] || 1); };
  globalThis.PRACTICE = { near, read };
  if (!globalThis.KIT) return;
  const { el, btn, row, save, paint, state, $$ } = KIT, html = (tag, t, className = '') => { const n = el(tag, { className }); n.innerHTML = t; return n; };
  $$('.exer').forEach(x => {
    const T = JSON.parse(x.querySelector('script').textContent), msg = el('div', { className: 'msg', role: 'status', hidden: true }), body = el('div'), mark = () => x.classList.toggle('ok', !!state.task[T.id]);
    const tell = (t, cls = '') => { msg.hidden = false; msg.className = 'msg ' + cls; msg.innerHTML = t; }, win = t => { state.task[T.id] = 1; save(); mark(); paint(); tell(t, 'good'); }, tools = row();
    if (T.kind === 'sort') {
      const R = T.rows.map((r, i) => { const s = el('select', { id: `${T.id}-${i}` }, el('option', { value: '', textContent: 'Choose…' }), T.boxes.map(b => el('option', { value: b, textContent: b }))), why = el('p', { className: 'why', hidden: true }), l = html('label', r.t); l.htmlFor = s.id; const li = el('li', {}, l, s, why); s.onchange = () => { li.className = ''; why.hidden = true; }; return { r, s, why, li }; });
      const check = all => { let good = 0; for (const { r, s, why, li } of R) { if (all) s.value = r.a; const ok = s.value === r.a; good += ok; li.className = s.value ? (ok ? 'y' : 'n') : ''; why.hidden = !ok; why.innerHTML = r.why; } return good; };
      body.append(el('ul', { className: 'sorts' }, R.map(o => o.li))); tools.append(btn('Check my answer', () => { const g = check(); g === R.length ? win('All right.') : tell(`${g} of ${R.length} are right. Change the others and check again.`, 'bad'); }, 'go'), btn('Show the answers', () => { check(true); tell('Read the reasons, not only the words.'); }));
    } else if (T.kind === 'guess') {
      const i = el('input', { type: 'text', id: T.id + '-n', inputMode: 'text', autocomplete: 'off', placeholder: 'for example 5000 or 5k' }), l = el('label', { className: 'fld', htmlFor: i.id }, `Your answer in ${T.unit}`, i), check = () => { const v = read(i.value); if (!(v >= 0)) return tell('Write a number, such as 5000, 5k or 2 million.', 'bad'); near(v, T) ? win(`Close enough. ${T.after}`) : tell(v > T.answer ? 'Too much. Try again, or take the hint.' : 'Too little. Try again, or take the hint.', 'bad'); };
      i.addEventListener('keydown', e => { if (e.key === 'Enter') check(); }); body.append(l); tools.append(btn('Check my answer', check, 'go'), btn('Hint', () => tell(T.hint)), btn('Show the answer', () => tell(T.after)));
    } else {
      const N = T.rows.length; let cur = T.rows.map((_, i) => i); /* a fixed mix that is never right */ cur = [...cur.filter(i => i % 2), ...cur.filter(i => !(i % 2)).reverse()]; const list = el('ol', { className: 'orders' });
      const draw = (focus, good) => { list.replaceChildren(...cur.map((r, i) => { const move = (d, t) => { const b = btn(t, () => { [cur[i], cur[i + d]] = [cur[i + d], cur[i]]; msg.hidden = true; draw([i + d, d]); }); b.disabled = !cur[i + d] && cur[i + d] !== 0; b.ariaLabel = `${d < 0 ? 'Move up' : 'Move down'}: ${T.rows[r].t.replace(/<[^>]+>/g, '')}`; return b; }; return el('li', { className: good ? (r === i ? 'y' : 'n') : '' }, el('div', {}, html('span', T.rows[r].t), good && r === i ? html('p', T.rows[r].why, 'why') : null), move(-1, '↑'), move(1, '↓')); })); if (focus) { const b = list.children[focus[0]].querySelectorAll('button'); (b[focus[1] < 0 ? 0 : 1].disabled ? b[focus[1] < 0 ? 1 : 0] : b[focus[1] < 0 ? 0 : 1]).focus(); } };
      draw(); body.append(list); tools.append(btn('Check my answer', () => { const g = cur.filter((r, i) => r === i).length; draw(null, true); g === N ? win('That is the order.') : tell(`${g} of ${N} are in the right place.`, 'bad'); }, 'go'), btn('Show the order', () => { cur = T.rows.map((_, i) => i); draw(null, true); tell('Read why each step is where it is.'); }));
    }
    x.append(body, tools, msg); mark();
  });
})();

/* Shared behaviour of the single-topic guides: progress, quizzes, question filter, mock interview. */
window.KIT = (() => {
  const slug = document.currentScript.dataset.guide, KEY = 'guide:' + slug;
  let S; const load = () => { try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { S = {}; } for (const k of ['read', 'task', 'text', 'weak']) S[k] ||= {}; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window: progress lasts until the page closes */ } };
  load();
  /* el('p', { className: 'x' }, child, child) */
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k != null) n.append(k); return n; };
  const btn = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
  const row = (...k) => el('div', { className: 'row' }, k);
  const live = el('div', { className: 'sr', role: 'status' }); document.body.append(live);
  const say = t => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* parts that demos share */
  const head = (t, s) => [el('h3', { textContent: t }), el('p', { className: 'sub', textContent: s })];
  const pick = (label, options, on, cur = options[0][0]) => { const r = row(); r.setAttribute('role', 'group'); r.setAttribute('aria-label', label); r.append(...options.map(([v, t]) => { const b = btn(t, () => { $$('button', r).forEach(x => x.setAttribute('aria-pressed', x === b)); on(v); }); b.setAttribute('aria-pressed', v === cur); return b; })); return r; };
  /* Back and Next through n views; draw(i) shows view i and returns the sentence to read out */
  const stepper = (n, draw, first = 0) => { let i = first; const go = d => { i += d; const t = draw(i); back.disabled = !i; next.disabled = i === n - 1; if (d) say(t || ''); }; const back = btn('Back', () => go(-1)), next = btn('Next step', () => go(1), 'go'); go(0); return row(back, next); };

  const paint = () => {
    const links = $$('[data-ch]'); links.forEach(a => a.classList.toggle('read', !!S.read[a.dataset.ch]));
    const all = new Set(links.map(a => a.dataset.ch)), n = [...all].filter(c => S.read[c]).length, bar = document.getElementById('bar');
    if (bar) { bar.style.width = `${100 * n / all.size}%`; document.getElementById('ptext').textContent = `${n} of ${all.size} chapters done, ${Object.keys(S.task).length} tasks solved`; }
    $$('[data-done]').forEach(b => { const on = !!S.read[b.dataset.done]; b.textContent = on ? 'Done. Press to undo' : 'Mark this chapter as done'; b.classList.toggle('go', !on); });
  };
  $$('[data-done]').forEach(b => { b.onclick = () => { const c = b.dataset.done; if (S.read[c]) delete S.read[c]; else S.read[c] = 1; save(); paint(); say(S.read[c] ? 'Chapter marked as done' : 'Chapter not done'); }; });
  document.getElementById('reset')?.addEventListener('click', e => { const b = e.currentTarget; if (b.dataset.sure) { S = {}; save(); load(); paint(); delete b.dataset.sure; b.textContent = 'Cleared'; } else { b.dataset.sure = 1; b.textContent = 'Press again to clear'; } });
  addEventListener('storage', e => { if (e.key === KEY) { load(); paint(); } });

  /* the chapter list starts closed on a phone */
  const side = document.querySelector('.side details'); if (side) { const m = matchMedia('(max-width:980px)'), set = () => { side.open = !m.matches; }; set(); m.addEventListener('change', set); const cur = side.querySelector('[aria-current]'), box = document.querySelector('.side'); if (cur && !m.matches) box.scrollTop = cur.offsetTop - 200; }

  $$('.quiz').forEach(q => { const why = q.querySelector('.why'); $$('button', q).forEach(b => { b.onclick = () => { const ok = b.dataset.ok === '1'; $$('button', q).forEach(x => x.classList.remove('wrong')); b.classList.add(ok ? 'right' : 'wrong'); why.hidden = false; why.innerHTML = `<b>${ok ? 'Right.' : 'Not this one.'}</b> ${b.dataset.why}`; }; }); });

  const main = document.querySelector('main');
  $$('.filter button').forEach(b => { b.onclick = () => { main.dataset.only = b.dataset.f; $$('.filter button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });

  /* a link to #id inside a closed <details> opens it */
  const reveal = () => { let t; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; } for (let d = t?.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };
  addEventListener('hashchange', reveal); reveal();

  const demos = { mock(root) {
    const all = $$('.bank').flatMap(s => $$('.qa', s).map(q => ({ from: s.dataset.name, often: q.classList.contains('often'), q: q.querySelector('.qt').textContent, a: $$('.ans p', q).filter(p => !p.querySelector('a[href$=".html"]')).map(p => p.textContent) })));
    const which = el('select', { ariaLabel: 'Which questions' }), q = el('p', { className: 'big', textContent: 'Press “Ask me”, answer out loud for up to 90 seconds, then compare.' }), clock = el('span', { className: 'sub' }), ans = el('div', { className: 'msg', hidden: true }), rate = row(btn('I knew it', () => mark(false)), btn('Ask me again later', () => mark(true)));
    const show = btn('Show the answer', () => { clearInterval(timer); clock.textContent = ''; ans.replaceChildren(...cur.a.map(t => el('p', { textContent: t }))); ans.hidden = rate.hidden = false; show.hidden = true; }); let cur, timer; rate.hidden = show.hidden = true;
    const weak = () => all.filter(x => S.weak[x.q]).length, fill = () => { const v = which.value || 'often'; which.replaceChildren(...[['often', `Asked often (${all.filter(x => x.often).length})`], ['all', `All (${all.length})`], ['weak', `To repeat (${weak()})`]].map(([value, textContent]) => el('option', { value, textContent }))); which.value = v; };
    const mark = again => { if (again) S.weak[cur.q] = 1; else delete S.weak[cur.q]; save(); fill(); ask(); };
    const ask = () => { clearInterval(timer); const pool = all.filter(x => which.value === 'all' || (which.value === 'often' ? x.often : S.weak[x.q])), rest = pool.filter(x => x !== cur), from = rest.length ? rest : pool; ans.hidden = rate.hidden = true; if (!from.length) { show.hidden = true; clock.textContent = ''; q.textContent = 'Nothing to repeat. Choose another list.'; return; } cur = from[Math.random() * from.length | 0]; q.textContent = cur.q; say(cur.q); show.hidden = false; let left = 90; const tick = () => { clock.textContent = left > 0 ? `${left} seconds left` : 'Time is up. Finish your sentence.'; if (left-- <= 0) clearInterval(timer); }; tick(); timer = setInterval(tick, 1000); };
    fill(); root.append(el('h3', { textContent: 'Mock interview' }), el('p', { className: 'sub', textContent: 'Random questions with a clock. Speaking is different from reading, so say it aloud.' }), row(which, btn('Ask me', ask, 'go'), clock), q, row(show), ans, rate);
  } };
  const start = extra => { Object.assign(demos, extra); $$('.demo[data-demo]').forEach(r => { if (r.childNodes.length) return; const f = demos[r.dataset.demo]; if (!f) return; try { f(r); } catch (e) { console.error(e); r.append(el('p', { className: 'msg bad', textContent: 'This demo could not start.' })); } }); };
  start({}); paint();
  return { el, btn, row, say, head, pick, stepper, start, paint, save, $$, get state() { return S; } };
})();

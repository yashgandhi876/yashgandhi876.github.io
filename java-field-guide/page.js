/* Progress ticks, chapter bar, copy buttons, questions filter */
(() => {
  const KEY = 'javafg-progress', $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
  const boxes = all('.days input');
  const update = () => {
    const n = boxes.filter(b => b.checked).length;
    $('bar').style.width = n / boxes.length * 100 + '%';
    $('ptext').textContent = `${n} of ${boxes.length} skills ticked`;
    all('details.week').forEach(w => {
      const b = [...w.querySelectorAll('.days input')], d = b.filter(x => x.checked).length, c = w.querySelector('[data-count]');
      c.firstChild.nodeValue = `${d}/${b.length}`;
      c.classList.toggle('done', d === b.length);
    });
  };
  const load = () => boxes.forEach(b => { b.checked = !!saved[b.id]; });
  load(); update();
  boxes.forEach(b => b.addEventListener('change', () => { saved[b.id] = b.checked; persist(); update(); }));

  /* the bar shows where you are */
  const nav = document.querySelector('.weeknav'), links = all('.weeknav a'), spots = links.map(a => document.querySelector(a.hash));
  let cur;
  const mark = () => {
    let k = -1;
    spots.forEach((s, i) => { if (s.getBoundingClientRect().top < 120) k = i; });
    if (k === cur) return;
    cur = k;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (k >= 0) nav.scrollLeft = links[k].offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + links[k].offsetWidth / 2;
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  /* a link to a chapter, or to something inside one, opens it */
  const open = h => {
    let t;
    try { t = h && document.querySelector(h); } catch (e) {}
    const w = t?.closest('details.week');
    if (w) w.open = true;
    return t;
  };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) open(a.hash); });
  if (location.hash) open(location.hash)?.scrollIntoView();
  addEventListener('beforeprint', () => all('details').forEach(d => { d.open = true; }));

  $('expand').onclick = () => all('details.week').forEach(d => { d.open = true; });
  $('collapse').onclick = () => all('main details').forEach(d => { d.open = false; });
  $('hot').onclick = () => {
    const on = document.documentElement.classList.toggle('hotonly');
    $('hot').setAttribute('aria-pressed', on);
    $('hot').textContent = on ? 'Show everything again' : 'Only ★ questions';
    if (on) $('expand').click();
  };
  let armed;
  $('reset').onclick = () => {
    const b = $('reset');
    if (!armed) { b.textContent = 'Press again to clear'; armed = setTimeout(() => { armed = 0; b.textContent = 'Clear my progress'; }, 4000); return; }
    clearTimeout(armed); armed = 0; saved = {}; persist(); load(); update();
    dispatchEvent(new Event('javafg:reset'));
    b.textContent = 'Clear my progress';
  };

  /* Copy gives a whole file that runs, not only the lines you see */
  all('.code:not(.out)').forEach(c => {
    const pre = c.querySelector('pre'), b = document.createElement('button');
    b.type = 'button'; b.className = 'copy';
    const label = 'data-java' in c.attributes ? 'Copy full file' : 'Copy';
    b.textContent = label;
    b.setAttribute('aria-label', label + ': ' + c.querySelector('.lbl').textContent);
    const text = () => 'data-java' in c.attributes
      ? javaFile(pre.querySelector('.decl')?.textContent ?? '', pre.querySelector('.main').textContent) : pre.textContent;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(text()); b.textContent = 'Copied'; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; }
      setTimeout(() => { b.textContent = label; }, 1800);
    };
    c.append(b);
  });
})();

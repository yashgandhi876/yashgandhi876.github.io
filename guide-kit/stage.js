/* Runs the reader's code in a small page of its own (an iframe without access to this page).
   const stage = KIT.stage('stage.html'); await stage(box, { src, test }) → { ok, text } */
KIT.stage = page => (box, job) => new Promise((res, rej) => {
  const { el } = KIT, f = el('iframe', { className: 'stagef', title: 'Your running app', src: page }), log = el('div', { className: 'slog', hidden: true });
  f.setAttribute('sandbox', 'allow-scripts allow-forms'); if (job.focus) f.allow = 'focus-without-user-activation *'; /* tests that type need the focus */ box.replaceChildren(f, log);
  let over = false; const end = (fn, v) => { if (!over) { over = true; clearTimeout(t); fn(v); } };
  const t = setTimeout(() => { f.remove(); end(rej, new Error('This took too long. Is there an endless loop, or no connection?')); }, 25000);
  /* Safari slows down a frame that is not on the screen, and then a right answer that needs time is marked wrong */
  const r = f.getBoundingClientRect(); if (r.top > innerHeight - 80 || r.bottom < 0) f.scrollIntoView({ block: 'center' });
  const line = (text, cls = '') => { log.hidden = false; if (log.childElementCount < 60) log.append(el('p', { textContent: text, className: cls })); };
  const on = e => { if (!f.isConnected) { removeEventListener('message', on); return; } if (e.source !== f.contentWindow) return; const m = e.data || {};
    if (m.ready) f.contentWindow.postMessage(job, '*');
    if (m.h) f.style.height = Math.min(620, Math.max(56, m.h)) + 'px';
    if (m.log !== undefined) line(m.log);
    if (m.warn) line(m.warn, 'warn');
    if (m.err) { line(m.err, 'bad'); if (m.stop) { f.hidden = true; end(res, { ok: false, text: 'The app stopped with an error. Read the message below.' }); } }
    if (m.done) end(res, m.done); };
  addEventListener('message', on);
});

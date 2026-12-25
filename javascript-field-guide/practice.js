/* Run buttons and tasks: JavaScript in a worker, TypeScript through the real compiler first, page code in a small page of its own (stage.html) */
(() => {
  const { html, rows, judge, cases, tint } = JSRUN, stage = KIT.stage('stage.html');
  let worker, n = 0; const jobs = new Map();
  const types = (code, tests = '') => new Promise((ok, no) => {
    if (!worker) { worker = new Worker('ts-worker.js?v=1'); worker.onmessage = e => { jobs.get(e.data.id)?.[0](e.data); jobs.delete(e.data.id); }; worker.onerror = () => { for (const [, f] of jobs.values()) f(new Error('The TypeScript compiler could not load. Check your connection and try again.')); jobs.clear(); worker = null; }; }
    jobs.set(++n, [ok, no]); worker.postMessage({ id: n, code, tests }); });
  const first = box => { if (!worker) box.innerHTML = '<p class="cnt">Loading the TypeScript compiler, about 1 MB the first time…</p>'; };
  KIT.practice({ label: 'Your code', tint, html: a => a.join(''), placeholder: () => 'Write your code here',
    async mount(out, code) { const kind = out.closest('.box').dataset.lang;
      if (kind === 'dom') { const box = out.closest('.box'); await stage(out, { html: box.dataset.html, src: code }); return; }
      if (kind === 'ts') { first(out); const t = await types(code); out.innerHTML = html([...t.rows, ...await rows(t.js)]); return; }
      out.innerHTML = html(await rows(code)) || '<p class="cnt">Done. Nothing was printed.</p>'; },
    async grade(code, T, out) {
      if (T.lang === 'dom') { const r = await stage(out, { html: T.html, src: code, test: T.test }); return r; }
      let run = code, test = T.test;
      if (T.lang === 'ts') { first(out); const t = await types(code, T.test), bad = [...t.rows.map(r => r.bad), ...t.tests]; if (bad.length) return { ok: false, text: 'The compiler is not happy yet.', got: cases(bad.map(x => [false, x])) }; run = t.js; test = t.jsTests; }
      const got = await judge(run, test), ok = got.every(g => g[0]); return { ok, text: ok ? '' : 'Not yet. Look at the first ✕.', got: cases(got) }; } });
})();

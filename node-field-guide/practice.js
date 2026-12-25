/* Each run gets a worker of its own. nd.js (Express and Node's own stream code) loads there. */
globalThis.NDP = (() => { const { esc } = NDT;
  const plain = b => { const m = /^<!DOCTYPE html>[\s\S]*<pre>([\s\S]*)<\/pre>/.exec(b); return m ? 'an HTML page that says: ' + m[1].replace(/<br>|&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>') : b; };
  const html = ({ rows = [] } = {}) => rows.length ? `<div class="term">${rows.map(r => r.log !== undefined ? `<p>${esc(r.log) || ' '}</p>` : r.err !== undefined ? `<p class="bad">${esc(r.err)}</p>` : r.pass ? `<p class="pass">✔ ${esc(r.pass)}</p>` : r.fail ? `<p class="bad">✖ ${esc(r.fail)}: ${esc(r.why)}</p>` : r.ask ? `<p class="ask">→ ${esc(r.ask)}</p>` : `<p class="got"><b class="s${String(r.got)[0]}">${r.got}</b> <i>${esc([r.type.replace('; charset=utf-8', ''), ...r.extra].filter(Boolean).join(' · '))}</i>${r.body ? `<span>${esc(plain(r.body))}</span>` : ''}</p>`).join('')}</div>` : '';
  return { html }; })();
if (globalThis.KIT) (() => {
  const go = job => new Promise((ok, no) => { const w = new Worker('worker.js'), t = setTimeout(() => { w.terminate(); no(new Error('This took too long. Is there an endless loop?')); }, 12000); w.onmessage = e => { clearTimeout(t); w.terminate(); ok(e.data); }; w.onerror = e => { clearTimeout(t); w.terminate(); e.preventDefault?.(); no(new Error(e.message || 'The practice could not load. Check your connection and try again.')); }; w.postMessage(job); });
  KIT.practice({ label: 'Node.js code', tint: NDT.tint, html: r => NDP.html(Array.isArray(r) ? r[0] : r), placeholder: () => 'Your code…',
    run: text => go({ text }), grade: async (text, t) => { const r = await go({ text, test: t.test }); return { ok: r.ok, text: r.text, got: r.rows?.length ? r : undefined }; } });
})();

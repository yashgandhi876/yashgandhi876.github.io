/* Inside stage.html: shows the HTML of an example, runs the reader's code on it and plays the test. guide-kit/stage.js is the other side. */
(() => {
  const post = m => parent.postMessage(m, '*'), page = document.getElementById('page');
  const text = v => typeof v === 'string' ? v : v instanceof Element ? `<${v.tagName.toLowerCase()}${v.id ? '#' + v.id : ''}>` : v && typeof v === 'object' ? JSON.stringify(v) : String(v);
  console.log = (...v) => post({ log: v.map(text).join(' ') });
  const fail = e => post({ err: e?.message ? `${e.name}: ${e.message}` : text(e) });
  addEventListener('error', e => { fail(e.error || e.message); });
  addEventListener('unhandledrejection', e => { fail(e.reason); });
  addEventListener('submit', e => { if (!e.defaultPrevented) { e.preventDefault(); post({ err: 'The form was sent and the page would reload now. Did you forget preventDefault()?' }); } });
  new ResizeObserver(() => post({ h: document.documentElement.offsetHeight + 4 })).observe(document.body);
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => { const n = page.querySelector(s); if (!n) throw new Error(`There is no ${s} on the page.`); return n; }, all = s => [...page.querySelectorAll(s)];
  const type = (s, v) => { const n = $(s); n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  addEventListener('message', async e => { if (e.source !== parent) return; const { html, src, test } = e.data; page.innerHTML = html;
    try { await new Function(`return (async () => {\n${src}\n})()`)(); } catch (x) { fail(x); return post({ done: { ok: false, text: 'Your code stopped with an error. Read the message below.' } }); }
    if (!test) return post({ done: { ok: true } });
    const check = (name, got, want) => { if (!same(got, want)) throw { miss: `${name}: expected ${text(want)}, got ${text(got)}` }; };
    try { await new Function('check', '$', 'all', 'type', 'wait', `return (async () => {\n${test}\n})()`)(check, $, all, type, wait); post({ done: { ok: true, text: '' } }); } catch (x) { post({ done: { ok: false, text: x.miss ? 'Not yet. ' + x.miss : 'Not yet. ' + (x.message || x) } }); }
  });
  post({ ready: true });
})();

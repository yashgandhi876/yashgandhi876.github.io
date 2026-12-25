/* The practice S3 is in s3.js. jmespath.js (for --query) loads when it is needed. */
(() => {
  const need = text => /--query/.test(text) && !globalThis.jmespath ? KIT.load('jmespath.js') : null;
  /* policies and lifecycle rules: JSON, then lines with "? " that are sent against it */
  const rules = text => { const L = text.split('\n'), asks = L.filter(l => /^\? /.test(l)).map(l => l.slice(2)), json = L.filter(l => !/^\? /.test(l)).join('\n'); return /"Rules"/.test(json) ? S3.plan(json, { asks }) : S3.judge(json, { asks, kind: /"Principal"/.test(json) ? 'bucket' : 'identity' }); };
  const html = r => { const x = Array.isArray(r) && r.length === 1 && (r[0]?.rows || Array.isArray(r[0])) ? r[0] : r; return x.rows ? S3.table(x) : S3.html(x); };
  globalThis.S3.rules = rules; globalThis.S3.show = html;
  if (globalThis.KIT) KIT.practice({ label: 'Commands', tint: S3.tint, html, placeholder: t => t.mode ? 'JSON' : 'aws s3 …',
    run: async text => { if (/^\? /m.test(text)) return rules(text); await need(text); return S3.run(text).out; },
    grade: async (text, t) => { if (!t.mode) await need(text + t.sol + (t.given || '')); const r = t.mode === 'policy' ? S3.gradePolicy(text, t) : t.mode === 'life' ? S3.gradeLife(text, t) : S3.grade(text, t); return { ...r, got: r.result }; } });
})();

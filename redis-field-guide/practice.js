/* The practice Redis is in redis.js. lua.js loads when somebody uses EVAL. */
(() => {
  const need = text => /\beval(sha)?\b/i.test(text) && !globalThis.LUA ? KIT.load('lua.js') : null;
  KIT.practice({ label: 'Redis commands', tint: RDS.tint, html: r => RDS.html(Array.isArray(r?.[0]) ? r[0] : r), placeholder: () => 'SET key value',
    run: async text => { await need(text); return RDS.run(text).out; }, grade: async (text, t) => { await need(text + t.sol + (t.then || '')); return RDS.grade(text, t); } });
})();

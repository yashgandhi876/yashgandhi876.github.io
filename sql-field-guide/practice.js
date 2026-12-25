/* The database file (1.3 MB) loads on the first run. */
(() => {
  const Q = SQLG, db = () => Q.boot(() => KIT.load('sql-asm.js').then(() => window.initSqlJs()));
  KIT.practice({ label: 'SQL', tint: Q.tint, html: Q.html, placeholder: t => t.state ? 'Write your statement here' : 'SELECT …',
    run: async sql => { const d = Q.open(await db()); try { return Q.run(d, sql); } finally { d.close(); } },
    grade: async (sql, t) => Q.grade(await db(), sql, t) });
})();

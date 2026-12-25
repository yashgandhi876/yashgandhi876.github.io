/* mingo.js runs the queries. It loads on the first run. */
(() => {
  const Q = MDB, lib = () => Q.boot(() => KIT.load('mingo.js').then(() => window.mingo));
  KIT.practice({ label: 'MongoDB statement', tint: Q.tint, html: Q.html, placeholder: () => 'db.…',
    run: async src => Q.run(Q.open(await lib()), src),
    grade: async (src, t) => Q.grade(await lib(), src, t) });
})();

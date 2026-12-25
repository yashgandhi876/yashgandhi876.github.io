/* The reader's code runs in stage.html, a page of its own. ng.js (Angular) loads there, on the first run. */
(() => {
  const stage = KIT.stage('stage.html');
  KIT.practice({ label: 'Angular code', tint: NGT.tint, html: () => '', placeholder: () => 'Your code…',
    mount: (box, src) => stage(box, { src }),
    grade: (src, t, box) => stage(box, { src, test: t.test }) });
})();

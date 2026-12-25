/* The reader's code runs in stage.html, a page of its own. rc.js (React and Redux) loads there, on the first run. */
(() => {
  const stage = KIT.stage('stage.html');
  const focus = src => /\buserEvent\b/.test(src);
  KIT.practice({ label: 'React code', tint: RCT.tint, html: () => '', placeholder: () => 'Your code…',
    mount: (box, src) => stage(box, { src, focus: focus(src) }),
    grade: (src, t, box) => stage(box, { src, focus: focus(src), test: t.test }) });
})();

/* Runs the code of the reader away from the page, so that a loop without an end can be stopped. */
importScripts(...['java.js', 'javalib.js', 'judge.js'].map(f => f + location.search));
onmessage = ({ data: { id, kind, lang, src, P } }) => { let r; try { r = kind === 'print' ? JUDGE.print(lang, src) : JUDGE.judge(lang, src, P); } catch (e) { r = { error: `This can’t run here: ${e.message}`, err: e.message, out: '', cases: [] }; } postMessage({ id, r }); };

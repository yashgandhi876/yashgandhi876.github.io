/* The TypeScript compiler, away from the page so that it stays quick */
importScripts('ts.js', 'types.js');
onmessage = e => { const { id, code, tests } = e.data; try { postMessage({ id, ...JSTS.check(code, tests) }); } catch (error) { postMessage({ id, rows: [{ bad: error.message }], tests: [], js: '' }); } };

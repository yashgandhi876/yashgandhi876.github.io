/* The parts of build.mjs that guides with Java share: ```problem blocks, and examples that really run while building. Needs java.js, javalib.js, judge.js and lab.js. */
import { esc, inline } from '../kit.mjs';

const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
export const blocks = (JUDGE, LAB, two = true) => {
  const examples = [], problems = [];

  /* ```code label, then java: and js: parts. Java: methods and void main(). Both must print the same. */
  const code = (b, c, n) => {
    const m = /^java:\n([\s\S]*?)\njs:\n([\s\S]*)$/.exec(b.text); if (!m) throw new Error(`${c.id}, ${b.label}: needs java: and js:`); const [, java, js] = m, a = JUDGE.print('java', java), s = JUDGE.print('js', js); n.run++;
    if (a.err || s.err) throw new Error(`${c.id}, ${b.label}: ${a.err ? 'Java ' + a.err : 'JS ' + s.err}`); if (a.out !== s.out) throw new Error(`${c.id}, ${b.label}: Java prints\n${a.out}\nbut JavaScript prints\n${s.out}`);
    examples.push({ file: c.id, label: b.label, java, js, out: a.out }); return `<div class="box" data-run><div class="lbl"><span>${inline(b.label)}</span></div><pre class="java" tabindex="0">${LAB.tint(java)}</pre><pre class="js" tabindex="0">${LAB.tint(js)}</pre><div class="out">${LAB.printed(a)}</div></div>`;
  };
  /* ```problem id | title | level: the text, then fn: (or cls: and op: lines), any:, hint:, test:, after:, java: and js: */
  const args = s => JSON.parse(`[${s}]`);
  const readProblem = (b, file) => {
    const [id, title, level] = b.label.split(' | '), [, head, java, js] = (two ? /^([\s\S]*?)\njava:\n([\s\S]*?)\njs:\n([\s\S]*)$/ : /^([\s\S]*?)\njava:\n([\s\S]*)$/).exec(b.text) || []; if (!java || (two && !js) || !LEVEL[level]) throw new Error(`${file}: problem ${b.label}`);
    const T = { id: `t-${id}`, title, level, text: [], ops: [], hints: [], tests: [], sol: java, js };
    const [top, begin] = head.split(/\nstart:\n/); if (begin) T.start = begin; for (const l of top.split('\n')) { const m = /^(fn|cls|op|any|hint|test|after): (.+)$/.exec(l); if (!m) { if (l.trim()) T.text.push(l); continue; } const [, k, v] = m; if (k === 'op') T.ops.push(v); else if (k === 'hint') T.hints.push(v); else if (k === 'test') { const i = v.lastIndexOf(' => '); T.tests.push([v.slice(0, i), JSON.parse(v.slice(i + 4))]); } else T[k] = v; }
    T.tests = T.tests.map(([a, want]) => [T.cls ? a.split('; ').map(x => { const m = /^(\w+)\((.*)\)$/.exec(x.trim()); if (!m) throw new Error(`${id}: ${x}`); return [m[1], ...args(m[2])]; }) : args(a), want]);
    if (!T.after || !T.hints.length || T.tests.length < 3) throw new Error(`${file}: ${id} needs after:, hint: and three test: lines`); if (!T.ops.length) delete T.ops; return T;
  };
  const problem = (b, c, n) => {
    const T = readProblem(b, c.id); if (problems.some(x => x.id === T.id)) throw new Error('id used twice: ' + T.id); n.tasks++;
    for (const [l, src] of [['java', T.sol], ...(two ? [['js', T.js]] : [])]) { const r = JUDGE.judge(l, src, T); if (!r.ok) throw new Error(`${T.id} in ${l}: ${r.error || JSON.stringify(r.cases.filter(x => !x.ok), null, 1)}`); if (JUDGE.judge(l, T.start || JUDGE.start(l, T), T).ok) throw new Error(`${T.id}: the start is already right`); if (T.shown ||= r.cases.slice(0, 2)) ; }
    problems.push({ ...T, file: c.id }); const { text, shown, ...J } = T, ex = shown.map(x => T.cls ? `<li><code>${esc(x.call)}</code></li>` : `<li><code>${esc(x.call)}</code> gives <code>${esc(x.want)}</code></li>`).join('');
    return `<div class="task" id="${T.id}"><p class="tq"><b>${esc(T.title)} <i class="lv ${T.level}">${LEVEL[T.level]}</i></b></p>${text.map(x => `<p>${inline(x)}</p>`).join('')}<ul class="exs${T.cls ? ' ops' : ''}">${T.cls ? `<li><code>${esc(shown[0].call)}</code></li>` : ex}</ul><noscript><pre>${LAB.tint(T.sol)}</pre></noscript><script type="application/json">${JSON.stringify(J).replace(/</g, '\\u003c')}</script></div>`;
  };
  return { examples, problems, code, problem };
};

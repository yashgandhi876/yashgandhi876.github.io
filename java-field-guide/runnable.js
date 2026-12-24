/* Turns the parts shown on the page into a complete Java file. Used by the Copy button and by test/run.mjs.
   decl = imports, types and methods; main = loose statements. */
function javaFile(decl, main) {
  const all = decl + '\n' + main;
  if (/void main\(/.test(all)) return decl ? decl + '\n' + main : main;   // already a whole program
  const imports = [], types = [], methods = [];
  let unit = [], pending = true;                       // pending: only comments and annotations so far
  const flush = () => {
    const text = unit.join('\n').trimEnd(); unit = []; pending = true;
    if (!text.trim()) return;
    const first = text.split('\n').find(l => l.trim() && !/^(\/\/|@(?!interface))/.test(l)) ?? '';
    (/^(?:(?:public|abstract|sealed|non-sealed|final) )*(?:class|interface|record|enum|@interface)\b/.test(first) ? types : methods).push(text);
  };
  const statements = [];
  for (const l of main.split('\n')) (/^import /.test(l) ? imports : statements).push(l);
  for (const l of decl.split('\n')) {
    if (/^import /.test(l)) { imports.push(l); continue; }
    const starts = /^[^\s})]/.test(l), label = /^(\/\/|@(?!interface))/.test(l);
    if (starts && !pending) flush();
    unit.push(l);
    if (starts && !label) pending = false;
  }
  flush();
  const indent = (s, n) => s.split('\n').map(l => l && ' '.repeat(n) + l).join('\n');
  /* lines inside a text block must keep their place relative to each other, and indenting all of them does that */
  return (imports.length ? imports.join('\n') + '\n\n' : '') +
    'public class Main {\n' +
    methods.map(m => indent(m, 4) + '\n\n').join('') +
    '    public static void main(String[] args) throws Exception {\n' + indent(statements.join('\n').trim(), 8) + '\n    }\n}\n' +
    types.map(t => '\n' + t + '\n').join('');
}
if (typeof module !== 'undefined') module.exports = { javaFile };

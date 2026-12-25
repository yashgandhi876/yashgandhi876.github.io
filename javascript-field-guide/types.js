/* Checks TypeScript with the real compiler. Runs in ts-worker.js and in Node (build and tests). Needs ts.js first. */
(root => {
  const ENV = `declare var console: { log(...v: any[]): void; info(...v: any[]): void; warn(...v: any[]): void; error(...v: any[]): void };
declare function setTimeout(fn: (...a: any[]) => void, ms?: number, ...a: any[]): number; declare function clearTimeout(id?: number): void;
declare function setInterval(fn: (...a: any[]) => void, ms?: number, ...a: any[]): number; declare function clearInterval(id?: number): void;
declare function queueMicrotask(fn: () => void): void; declare function structuredClone<T>(value: T): T;
declare function check(name: string, got: unknown, want: unknown): void; declare function wait<T>(ms: number, value?: T): Promise<T>;`;
  const cache = {};
  /* → { rows: [{ bad }], tests: [text], js }. rows: errors in the reader's code. tests: what the type tests found. */
  root.JSTS = { ENV, check(code, tests = '') {
    const { ts, libs } = root.TSC, options = { target: ts.ScriptTarget.ES2025, module: ts.ModuleKind.ESNext, lib: ['lib.es2025.d.ts'], strict: true, noEmit: true, types: [] };
    const text = `${code}\n;export {};\n${tests}`, files = { 'env.d.ts': ENV, 'main.ts': text }, mine = code.split('\n').length, all = text.split('\n');
    const host = { getSourceFile: (n, v) => { const b = n.split('/').pop(); if (b === 'main.ts') return ts.createSourceFile(n, text, v, true); return cache[b] ||= (files[b] ?? libs[b]) === undefined ? undefined : ts.createSourceFile(n, files[b] ?? libs[b], v); }, getDefaultLibFileName: () => 'lib.es2025.d.ts', getDefaultLibLocation: () => '', writeFile() {}, getCurrentDirectory: () => '', getCanonicalFileName: f => f, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n', fileExists: f => f in files || f.split('/').pop() in libs, readFile: f => files[f] ?? libs[f.split('/').pop()] };
    const rows = [], found = [], program = ts.createProgram(['env.d.ts', 'main.ts'], options, host);
    /* the test in which an error was found, without the ones beside it */
    const part = pos => { let n = program.getSourceFile('main.ts').statements.find(s => s.getStart() <= pos && s.end > pos); const inner = n?.expression?.body?.statements?.find(s => s.getStart() <= pos && s.end > pos); n = inner || n; return n ? n.getText() : ''; };
    for (const d of ts.getPreEmitDiagnostics(program)) { const at = d.file ? d.file.getLineAndCharacterOfPosition(d.start).line : 0, words = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      if (!d.file || at < mine) rows.push({ bad: `Line ${at + 1}: ${words} (TS${d.code})`, code: d.code });
      else if (d.code === 2578) found.push(`Your types allow something they should refuse: ${all[at + 1].trim()}`);
      else { const s = `Your types refuse something they should allow: ${part(d.start)}`; if (!found.some(f => f.startsWith(s))) found.push(`${s} (${words.split('\n')[0]})`); } }
    const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2025, module: ts.ModuleKind.ESNext } }).outputText.replace(/^(export \{\}|"use strict");?$/gm, ''), jsTests = tests && ts.transpileModule(tests, { compilerOptions: { target: ts.ScriptTarget.ES2025, module: ts.ModuleKind.ESNext } }).outputText.replace(/^(export \{\}|"use strict");?$/gm, '');
    return { rows, tests: found, js, jsTests }; } };
})(globalThis);

/* Makes ts.js, the TypeScript compiler for the page (loaded only when somebody runs a TypeScript example). Needs typescript@6 and esbuild:
   TS=<folder with node_modules> node entry.mjs */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
const need = createRequire(join(process.env.TS, 'x.js')), esbuild = need('esbuild'), file = need.resolve('typescript'), lib = dirname(file), libs = {};
const add = n => { const f = `lib.${n}.d.ts`; if (libs[f]) return; const t = readFileSync(join(lib, f), 'utf8'); libs[f] = 1; for (const [, r] of t.matchAll(/reference lib="([^"]+)"/g)) add(r); libs[f] = t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\n/gm, ''); };
add('es2025');
const r = await esbuild.build({ stdin: { contents: `import ts from 'typescript'; globalThis.TSC = { ts, libs: ${JSON.stringify(libs)} };`, resolveDir: process.env.TS }, bundle: true, minify: true, write: false, format: 'iife', platform: 'browser', external: ['fs', 'path', 'os', 'crypto', 'inspector', 'perf_hooks', 'module', 'source-map-support'], logLevel: 'error', legalComments: 'none', charset: 'utf8' });
writeFileSync(new URL('ts.js', import.meta.url), `/* TypeScript ${need('typescript').version}, (c) Microsoft Corporation, Apache-2.0. See ts-LICENSE.txt. Made by entry.mjs. */\n` + r.outputFiles[0].text);
writeFileSync(new URL('ts-LICENSE.txt', import.meta.url), readFileSync(join(dirname(lib), 'LICENSE.txt'), 'utf8') + '\n\n' + readFileSync(join(dirname(lib), 'ThirdPartyNoticeText.txt'), 'utf8'));

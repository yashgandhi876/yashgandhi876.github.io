# JavaScript Field Guide

JavaScript from the first line to the interview, with TypeScript as its last part. Live at https://yashgandhi.app/javascript-field-guide/. Built with the shared kit in `../guide-kit/` (its README has the writing format).

- `content/*.md`: the chapters. `guide.mjs` has the list of chapters; raise `v` there when a `.js` or `.css` file changes.
- ```` ```js label ```` and ```` ```ts label ````: examples that run in the page. What they print comes from `content/out.json`. TypeScript examples show the errors of the compiler first; many have a mistake on purpose.
- ```` ```dom label ````: a line `html:` with the page, then code that works on it. It runs in `stage.html`, a frame of its own. ```` ```page ```` is only shown.
- ```` ```guess title ````: an output puzzle: code, `===`, `* right` and `- wrong` answers (` | ` is a new line), `> why`.
- ```` ```task id | title | easy ````, with `| ts` or `| dom` if it isn't JavaScript: text, then `hint:`, `after:`, `test:` lines, `start:` and `sol:`. A test calls `check(name, got, want)`; `wait(ms, value)` is there too. In TypeScript, `// @ts-expect-error` before a line tests that the types refuse it. In a page task, use `$`, `all` and `type`.
- `runner.js` runs JavaScript in a worker. `types.js` and `ts-worker.js` check TypeScript with `ts.js`, which `entry.mjs` makes from the `typescript` package (version 6, the last one that runs in a browser as a single file).
- `programs.js`: the programs of the step-by-step demos. `demos.js`: the demos.
- The start page sends links of the old one-page guide, such as `#closures`, to the new pages.

After a change to an example:

1. `node test/run.mjs --write` runs all examples and saves what they print.
2. `node build.mjs`
3. `node test/run.mjs` checks pages, examples, puzzles, tasks and demo programs. `TSC=<path to another tsc>` also compares the errors with that compiler.
4. `node ../guide-kit/test/browser.cjs javascript-field-guide` plays every page in a real browser.

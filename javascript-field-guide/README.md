# JavaScript Field Guide

JavaScript in plain words: live demos, code you can run on the page, output puzzles, coding tasks and interview questions.

**Use it here: https://yashgandhi.app/javascript-field-guide/**

Code that readers run stays in their browser, in a Web Worker.

## Change it

The page is built from `content/`. Edit a file there, then run `node build.mjs`. There is nothing to install. Puzzles, coding tasks and step-by-step programs are in `data.js`. If you change `style.css`, `runner.js`, `data.js` or `demos.js`, raise `V` in `build.mjs` so browsers fetch the new copy.

In `content/guide.md`, a comment after `console.log(…)` is a promise about what that line prints, and the tests check it. Two spaces and a bracket start an explanation: `// true  (because …)`. When the order matters, use one last line instead: `// Prints: a | b`.

## Tests

- `node test/run.mjs`: runs every code box, puzzle, step-by-step program and coding task. Needs Node 22 or later.
- `test/browser.js`: load it on the page and call `await testDemos()`. It plays every demo and marks the goals as done in that browser.

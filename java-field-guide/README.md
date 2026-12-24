# Java Field Guide

How Java works, in plain words, with live demos, code that was really run, and interview questions.

**Use it here: https://yashgandhi.app/java-field-guide/**

## Change it

The page is built from `content/`. Edit a file there, then run `node build.mjs`. There is nothing to install. If you change a `.js` or `.css` file, or a puzzle, raise `V` in `build.mjs` so browsers fetch the new copy.

In a Java code block, a line with only `---` separates the types and methods from the statements that go inside `main`. The `out` block after it must hold exactly what the code prints.

## Tests

- `node test/run.mjs`: compiles and runs every example, puzzle and practice solution, and compares the output with the page. Set `JAVA_HOME` to choose the Java version (21 or later).
- `node test/browser.js`: plays every demo and checks phone and desktop widths. Needs Playwright.

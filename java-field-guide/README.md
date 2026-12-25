# Java Field Guide

Java from the first line to the interview. Live at https://yashgandhi.app/java-field-guide/. Built with the shared kit in `../guide-kit/` (its README has the writing format); the Java that runs in the page is in `../guide-kit/java/`.

- `content/*.md`: the chapters. Edit these, then run `node build.mjs`. `guide.mjs` has the list of chapters. Raise `v` there when a `.js` or `.css` file changes.
- ```` ```java label ````: code, a line `===`, and what it prints. It runs in the page. Code without `main` is put into one.
- ```` ```real label ````: the same, but only a real Java can run it (threads, files, dates).
- ```` ```bad label ````: must not compile. ```` ```java25 ````: needs a newer Java than 21, and no test runs it.
- ```` ```guess title ````: an output puzzle: code, `===`, `* right` and `- wrong` answers, `> why`. ```` ```guessreal ````: the same without a Run button.
- ```` ```problem id | title | easy ````: a task. `fn:` with a signature (or `cls:` and `op:` lines), `test:` lines as `arguments => result`, `hint:`, `after:`, `start:` code if it should not begin empty, then the solution `java:`.
- ```` ```flow ````, ```` ```tree ````: pictures made from text. `demos.js`: the demos.
- The start page sends links of the old one-page guide, such as `#hashmap`, to the new pages.

Checks:

- `node test/run.mjs`: pages are up to date, every example prints what the page says, wrong answers are refused.
- `JAVA_HOME=/path/to/jdk21 node test/run.mjs`: also runs everything in a real Java.
- `node ../guide-kit/test/browser.cjs java-field-guide`: plays every page in a real browser.

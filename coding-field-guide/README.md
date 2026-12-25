# Coding Problems Field Guide

Data structures and algorithms by pattern. Live at https://yashgandhi.app/coding-field-guide/. Built with the shared kit in `../guide-kit/` (its README has the writing format).

- `content/*.md`: the chapters. Edit these, then run `node build.mjs`. `guide.mjs` has the list of chapters.
- ```` ```code label ````: an example with a `java:` part (methods and `void main()`) and a `js:` part. Both must print the same.
- ```` ```problem id | title | easy ````: text, then `fn:` with a Java signature (or `cls:` and `op:` lines for a class), `test:` lines as `arguments => result` in JSON, `hint:` lines, `after:` with the cost, `any: order` or `any: deep` if the order doesn't matter, then the solutions `java:` and `js:`. A list is written as an array, a tree level by level with null.
- The small Java that runs in the page, the checker and the editors are in `../guide-kit/java/`, shared with the Java guide.
- `demos.js`: the pictures.

Checks:

- `node test/run.mjs`: pages are up to date, both languages solve everything, wrong answers are refused.
- `JAVA_HOME=/path/to/jdk21 node test/run.mjs`: also runs every Java solution and example in a real Java.
- `node ../guide-kit/test/browser.cjs coding-field-guide`: plays every page in a real browser (Java). `node test/js.cjs`: the same problems in JavaScript.

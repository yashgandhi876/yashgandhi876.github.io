# System Design Field Guide

High-level design, software architecture and low-level design in plain words. Live at https://yashgandhi.app/system-design-field-guide/. Built with the shared kit in `../guide-kit/` (its README has the writing format).

- `content/*.md`: the chapters. Edit these, then run `node build.mjs`. `guide.mjs` has the list of chapters. If you change a `.js` or `.css` file, raise `v` in `guide.mjs` so browsers fetch the new copy.
- `demos.js`: the live demos and the picture on the cover. `practice.js`: the exercises that are not code.
- The small Java that runs in the page and its checker are in `../guide-kit/java/`.

This guide adds these kinds of block:

- `java label`: a Java example that runs in the page. `show label`: only shown.
- `sys` and `seq`: drawings made from text by `draw.mjs`, one for wide screens and one for phones. `sys` draws boxes with arrows, also class diagrams. `seq` draws who calls whom, in order. The build stops if a line runs through a box or a label has no room.
- `flow` and `card`: steps in a row, and a small card.
- `sort`, `order`, `guess`: exercises. Put things in groups, put steps in order, or estimate a number.
- `problem`: a Java task, the same format as in `../coding-field-guide`.

Checks:

- `node test/run.mjs`: pages are up to date, all Java solutions pass, wrong answers are refused. With `JAVA_HOME=/path/to/jdk21` it also runs them in a real Java.
- `node test/exercises.cjs`: plays the other exercises and the goals of the shop simulator in a browser. Needs Playwright.
- `node ../guide-kit/test/browser.cjs system-design-field-guide`: opens every page in a browser, runs every example, solves every Java task, plays every demo and checks phone and desktop widths. Needs Playwright.

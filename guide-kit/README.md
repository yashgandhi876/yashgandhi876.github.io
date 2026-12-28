# Guide kit

The shared parts of the single-topic guides: page template, styles, quizzes, saved progress, question filter and mock interview. `../sql-field-guide` is the example to copy.

A guide is a folder beside this one with `guide.mjs` (title, colours, chapters), `content/<chapter>.md`, `content/cover.html`, `content/summary.md` and a `build.mjs` that calls `build()` from `kit.mjs`. The kit has no dependencies.

## Writing format

| Line | Meaning |
|---|---|
| `## Title` | section |
| `= text` | "In plain words" box |
| `> text` | "Remember" box |
| `! text` | "Watch out" box |
| `~ text` | "Say it in an interview" box |
| `?* Question` | interview question that is asked often; the answer is on the lines below |
| `? Question` | interview question |
| `?+ Question` | question that could come next |
| `@demo id`, `@fig id` | a live demo, or a drawing from `content/figs/` |
| a `quiz` block | options: `* right answer \| why`, `- wrong answer \| why` |

Other blocks are handled by the guide's own `build.mjs`.

In `guide.mjs`, `seo` is the title a chapter gets in the browser tab and in Google, and `desc` is the text under it. When you add a chapter, also add its address to `../sitemap.xml` (without `.html`).

After a change here, rebuild and test every guide that uses the kit.

## Practice and demos

- `practice.js` gives Run buttons and tasks that check themselves. Put `@practice.js` first in the guide's `scripts` (`@` means this folder), and call `KIT.practice({ label, tint, html, run, grade, placeholder })`. `kit.mjs` has `readTask`, `taskHtml` and `boxHtml` for the build.
- `kit.js` gives demos `KIT.head`, `KIT.pick` and `KIT.stepper`.
- `node guide-kit/test/browser.cjs <guide folder> [folder for screenshots]` tests a guide in a real browser. With `ENGINE=webkit` in front it uses the engine of Safari. There, examples that show an error message can say `result changed`: Safari words its errors differently.
- `stage.js` runs the reader's code in an iframe of its own (`KIT.stage('stage.html')`), for guides whose code draws something. Then give `KIT.practice` a `mount(box, text)` in place of `run`. `../angular-field-guide` and `../react-field-guide` are the examples.
- For longer code, a task can have a `start:` part (the code to begin with) and several `test:` lines.

## `java/`: Java in the page

Used by the Java guide and the Coding Problems guide.

- `java.js`, `javalib.js`: a small Java. It knows int overflow, long, typed arrays, records, sealed types, generics, lazy streams, the usual collections and exceptions. It is not a compiler: it doesn't check types before it runs. No real threads and no files.
- `judge.js`: runs a solution against its tests. `worker.js` does that away from the page, so an endless loop can be stopped. `lab.js`: editors, Run buttons, results.
- `blocks.mjs`: the ```` ```code ```` and ```` ```problem ```` blocks for a guide's `build.mjs`.
- `real.mjs`: runs all solutions and examples again in the Java at `JAVA_HOME` and compares.

After a change here, build and test both guides.

# MongoDB Field Guide

MongoDB in plain words: 15 chapters, live demos, practice on a small database inside the page, and interview questions.

**Use it here: https://yashgandhi.app/mongodb-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. There is nothing to install. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs` so browsers fetch the new copy. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `js label`: a mongosh statement that runs in the page. The build runs it too and prints the result.
- `js! label`: the same, but it must fail.
- `show label`: only shown.
- `task id | question`: a practice task, with optional `hint:`, `order:` (the sorted field), `state:` (what to look at afterwards) and `after:` lines, then `sol:` and the solution. Answers are checked on two sets of data.

`mingo.js` is mingo 7.2.8 (licence in `mingo-LICENSE.txt`). `db.js` holds the practice data, reads the statements without `eval`, and corrects the places where mingo differs from a server.

## Tests

- `node test/run.mjs`: checks the pages, every statement and every solution. Add `MONGO="mongodb://..."` and the `mongodb` package to compare the results with a real server.
- `node guide-kit/test/browser.cjs mongodb-field-guide [folder for screenshots]`: runs every statement, solves every task, plays every demo and checks phone and desktop widths. Run it from the main folder of the repository. Needs Playwright.

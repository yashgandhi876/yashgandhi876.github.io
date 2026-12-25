# SQL Field Guide

SQL in plain words: 14 chapters, live demos, practice on a real database inside the page, and interview questions.

**Use it here: https://yashgandhi.app/sql-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. There is nothing to install. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs` so browsers fetch the new copy. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `sql label`: runs in the page. The build runs it too and prints the result.
- `sql! label`: the same, but it must fail.
- `sqlite label`: runs in the page, but uses words that MySQL or PostgreSQL don't have.
- `show label`: only shown, for other databases.
- `task id | question`: a practice task, with optional `hint:`, `order:`, `state:` and `after:` lines, then `sol:` and the solution. Answers are checked on two sets of data.

The database is SQLite 3.49.1, from sql.js (`sql-asm.js`, licence in `sql-js-LICENSE.txt`). `db.js` holds the practice tables.

## Tests

- `node test/run.mjs`: checks the pages, every query and every solution. Add `MYSQL="mysql ..."` or `PG="psql ..."` to compare the results with a real server.
- `node guide-kit/test/browser.cjs sql-field-guide [folder for screenshots]` (from the main folder of the repository): runs every query, solves every task, plays every demo and checks phone and desktop widths. Needs Playwright.

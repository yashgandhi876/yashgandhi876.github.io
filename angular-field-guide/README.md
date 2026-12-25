# Angular Field Guide

Angular 22 in plain words: 16 chapters, visual demos, practice with real Angular inside the page, and interview questions.

**Use it here: https://yashgandhi.app/angular-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node test/run.mjs --write`: it runs every app, saves what it shows in `content/out.json`, and builds the pages. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `ng label`: an app that runs in the page. The last component, or the one named `App`, is shown.
- `ng! label`: the same, but it must fail.
- `show label`: only shown.
- `task id | question`: `hint:`, `after:`, several `test:` lines (JavaScript, the helpers are in `stage.js`), `start:` with the code to begin with, `sol:` with the solution.

Import lines are left out. `stage.js` adds them. An `appConfig` in the code is used to start the app.

## How the practice works

`stage.html` runs in an iframe without access to the page. `stage.js` turns the TypeScript into JavaScript, lets Angular's own compiler do the rest, and answers `/api/…` requests from a small pretend server. `ng.js` is Angular, RxJS and Sucrase in one file (licences in `ng-LICENSES.txt`). To make a new one:

```
npm i @angular/{core,compiler,common,platform-browser,forms,router} rxjs sucrase esbuild
npx esbuild entry.mjs --bundle --minify --format=iife --target=es2022 --legal-comments=none --outfile=ng.js
```

## Tests

- `node test/run.mjs`: runs every app, and every task with its solution (must pass) and its first code (must not). Needs Playwright. With `NG=<folder>` that has `@angular/compiler-cli` and `typescript`, all code also goes through Angular's strict compiler.
- `node guide-kit/test/browser.cjs angular-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.

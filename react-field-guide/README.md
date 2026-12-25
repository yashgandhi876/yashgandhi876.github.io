# React Field Guide

React 19 and Redux Toolkit in plain words: 17 chapters, visual demos, practice with real React inside the page, and interview questions.

**Use it here: https://yashgandhi.app/react-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node test/run.mjs --write`: it runs every app, saves what it shows in `content/out.json`, and builds the pages. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `jsx label`: an app that runs in the page. The component named `App`, or the last one, is shown.
- `jsx? label`: the same, and React must warn about something.
- `jsx! label`: the same, but it must fail.
- `show label`: only shown.
- `task id | question`: `hint:`, `after:`, several `test:` lines (JavaScript, the helpers are in `stage.js`), `start:` with the code to begin with, `sol:` with the solution.

Import lines are left out. `stage.js` adds them. Code that calls `test(…)` shows the results of its tests instead of an app.

## How the practice works

`stage.html` runs in an iframe without access to the page. `stage.js` turns JSX into JavaScript and answers `/api/…` requests from a small pretend server. The address bar can't change there, so `BrowserRouter` is the router that works in memory. `rc.js` holds React in development mode, Redux Toolkit, React Router, Testing Library and Sucrase in one file (licences in `rc-LICENSES.txt`). To make a new one:

```
npm i react react-dom react-router react-redux @reduxjs/toolkit @testing-library/{react,dom,user-event} sucrase esbuild
npx esbuild entry.mjs --bundle --minify --format=iife --target=es2022 --legal-comments=none --define:process.env.NODE_ENV='"development"' --outfile=rc.js
```

## Tests

- `node test/run.mjs`: runs every app, and every task with its solution (must pass) and its first code (must not). Needs Playwright. With `RC=<folder>` that has `eslint` and `eslint-plugin-react-hooks`, the solutions are also checked against the rules of React.
- `node guide-kit/test/browser.cjs react-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.

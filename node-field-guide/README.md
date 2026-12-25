# Node.js Field Guide

Node.js 26 and Express 5 in plain words: 16 chapters, visual demos, practice with real Express inside the page, and interview questions.

**Use it here: https://yashgandhi.app/node-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node test/run.mjs --write`: it runs every example in real Node, saves the output in `content/out.json`, and builds the pages. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `node label`: runs in the page and in real Node. The two outputs must be the same.
- `real label`: real Node only, without a Run button. For things a page can't do: threads, processes, cluster. Lines such as `// file: price.mjs` begin a new file.
- `show label`: only shown.
- `task id | question`: `hint:`, `after:`, several `test:` lines (JavaScript, the helpers are in `grade` in `worker.js`), `start:` with the code to begin with, `sol:` with the solution.

A line such as `//> POST /tea [x-user: asha] {"cups":2}` is a request that is sent to the server after it has started.

## How the practice works

Each run gets a Web Worker (`worker.js`) without access to the page. `nd.js` holds the real Express, Node's own stream, events and buffer packages, and `engine/`: our rebuild of the event loop, `http`, `fs` in memory, and some of `crypto`. Nothing leaves the browser: `fetch` only reaches the server in the example. To make a new `nd.js`:

```
npm i express@5 readable-stream events buffer string_decoder path-browserify querystring-es3 url inherits @noble/hashes node-inspect-extracted esbuild
node engine/bundle.mjs <that folder>
```

## Tests

- `NODE=<node 26> PK=<folder with node_modules/express> node test/run.mjs`: runs every example in real Node and in the page's engine and compares them, then every task with its solution (must pass) and its first code (must not). Needs Playwright.
- `node guide-kit/test/browser.cjs node-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.

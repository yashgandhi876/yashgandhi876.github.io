# Redis Field Guide

Redis in plain words: 15 chapters, visual demos, a small Redis inside the page to type into, and interview questions.

**Use it here: https://yashgandhi.app/redis-field-guide/**

## Change it

The pages are built from `content/` and the chapter list in `guide.mjs`. Edit those, then run `node build.mjs`. It runs every example and every solution, and stops if a solution is wrong. If you change a `.js` or `.css` file, here or in `../guide-kit`, raise `v` in `guide.mjs`. The writing format is described in `../guide-kit/README.md`.

This guide adds these kinds of block:

- `redis label`: runs in the page. One command per line. `A> GET x` is a command of client A. `# text` is a comment. `sleep 5` moves the clock on by 5 seconds.
- `show label`: only shown.
- `task id | question`: `given:` (commands separated by ` ; `), `other:` (a second set of data for the check), `then:` (commands run afterwards, whose replies must be the same), `state: both` (compare the data and the last reply) or `state: then` (only what `then:` says), `hint:`, `sol:`.

## How the practice works

`redis.js` is our own small Redis: about 130 commands, several clients, expiry with a movable clock, transactions, Pub/Sub, streams and blocking commands. Nothing leaves the browser. `lua.js` runs scripts, and is loaded only when somebody uses `EVAL`. It is made from `engine/lua.mjs` and [Fengari](https://fengari.io) (licence in `lua-LICENSE.txt`).

## Tests

- `PORT=7001 CPORT=7002 node test/run.mjs`: runs every example and solution in the page's Redis and on a real Redis 8, and compares the replies. **The real server gets emptied.** Several ports with commas are quicker. `CPORT` is a server started with `--cluster-enabled yes`, for the hash slots. Without the ports, only the page's Redis is checked.
- `node guide-kit/test/browser.cjs redis-field-guide [folder for screenshots]`, from the main folder of the repository: plays the finished pages at phone and desktop widths.

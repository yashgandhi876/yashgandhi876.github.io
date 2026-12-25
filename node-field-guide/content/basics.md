= A small café with one waiter. The waiter takes your order, gives it to the kitchen, and goes to the next table at once. Nobody waits for the waiter to stand beside the stove. **Node.js** works like this: one thread that never waits, and helpers in the background that do.
## What Node is
JavaScript was made for the browser. Node.js takes the engine out of Chrome (it is called **V8**) and adds what a program on a server needs: files, network, processes.
| Part | Does |
|---|---|
| V8 | runs your JavaScript |
| libuv | waits for files, network and timers, and runs the **event loop** |
| Built-in modules | `node:fs`, `node:http`, `node:crypto` and others |
| npm | the shop with more than two million packages |
There is no `window` and no `document`. There is `process`, `Buffer` and `require` or `import`.
## Your first program
Press **Run**. The practice boxes follow the rules of Node 26. Their results were compared with a real Node.
```node Which one is printed first?
const fs = require('node:fs');
fs.writeFileSync('menu.txt', 'Masala Tea, 120');

fs.readFile('menu.txt', 'utf8', (err, text) => {
  console.log('2. the file says:', text);
});
console.log('1. I am not waiting for the file');
```
`readFile` starts the work and returns at once. The function you gave it is the **callback**. Node calls it when the file is there.
## Blocking and not blocking
Every function with `Sync` at the end makes the waiter stand at the stove. Nothing else happens until it is done.
@demo waiter
| | `fs.readFile` | `fs.readFileSync` |
|---|---|---|
| Your code | goes on | stops |
| Other users | are served | wait |
| Good for | servers | small scripts, and once at the start |
> One thread runs all your JavaScript. So never hold it up: no `Sync` functions and no long calculations while a server is answering people.
## Why one thread can serve thousands
A usual server request spends most of its time waiting: for the database, for a file, for another server. A server with one thread per user has thousands of threads that sleep. Node has one that works, and a list of things it waits for.
@fig parts
~ “Node runs my JavaScript on one thread. Waiting for the network or for files is done by the operating system and by libuv in the background. When something is ready, its callback goes into a queue, and the event loop runs it.”
## When Node fits, and when it doesn't
- **Good:** APIs, chat, live updates, streaming, servers that ask many other servers, tools for the command line.
- **Not good without help:** heavy calculations, such as video or big reports. They block the one thread. Chapter 7 shows ways out.
## Useful things that are always there
```node process: what your program knows about itself
console.log(process.version.split('.')[0], process.platform);
console.log(process.argv.length, 'arguments');
console.log('in the folder', typeof process.cwd());
process.env.SHOP = 'Tea Shop';
console.log(process.env.SHOP);
process.on('exit', code => console.log('goodbye, code', code));
```
Exit code 0 means “all went well”. Everything else means a problem. Other programs, such as Docker, look at it.
## Which version?
Even numbers (22, 24, 26) become **LTS**, “long-term support”: safe fixes for about 30 months. Use an LTS version for real work. Node 26 has been LTS since October 2026. From version 27 on, there is only one big version a year, and each one becomes LTS.
New versions can do more without extra packages: `fetch`, a test runner (`node --test`), `node --watch` to start again after a change, `node --env-file=.env`, and simple TypeScript files directly.
```real TypeScript without a build step: node main.ts
// file: main.ts
type Tea = { name: string; price: number };
const teas: Tea[] = [{ name: 'Masala', price: 120 }, { name: 'Green', price: 180 }];
const total = (list: Tea[]): number => list.reduce((sum, t) => sum + t.price, 0);
console.log(total(teas));
```
Node only removes the types. It doesn't check them. For that you still need `tsc`.
```task b1 | Read `a.txt` and `b.txt` without blocking, and print `both: tea and milk`, when both are there. The names of the files are already in place.
hint: fs.promises.readFile gives a promise. Promise.all waits for both.
test: eq(logs, ['both: tea and milk'], 'The log'); not(/Sync\('[ab]\.txt',\s*'utf8'|readFileSync/, 'Read them without Sync.')
start:
import fs from 'node:fs';
fs.writeFileSync('a.txt', 'tea');
fs.writeFileSync('b.txt', 'milk');

sol:
import fs from 'node:fs';
fs.writeFileSync('a.txt', 'tea');
fs.writeFileSync('b.txt', 'milk');

const [a, b] = await Promise.all([
  fs.promises.readFile('a.txt', 'utf8'),
  fs.promises.readFile('b.txt', 'utf8'),
]);
console.log(`both: ${a} and ${b}`);
```
```quiz A request in your server runs a loop of three seconds. What do the other users notice?
* They all wait three seconds | There is one thread for all JavaScript. While it calculates, nothing else runs.
- Nothing, each request has its own thread | In Node all requests share one thread.
- Only users of the same page wait | The thread is shared by the whole server.
```
?* What is Node.js?
A program that runs JavaScript outside the browser. It is built on V8 and libuv. It uses one thread for your code and never waits for input and output, so it can serve many connections at the same time.
?* Is Node single-threaded?
Your JavaScript runs on one thread. Around it there are more: libuv has a pool of four threads for files, DNS lookups and some crypto, and you can start worker threads yourself.
?* What does “non-blocking I/O” mean?
You start a read or a request and go on. The result comes later through a callback, a promise or an event. The thread is never idle while something else could run.
?* When should you not use Node?
When the main work is calculation: video, big numbers, machine learning. It would block the event loop. Use worker threads, another service, or a language made for it.
? What is the difference between Node and the browser?
Same language, other surroundings. Node has files, processes and servers, but no `window` and no page. In the browser it is the other way round.
? What is libuv?
A library in C. It gives Node the event loop, and one way to wait for files, network and timers on every operating system.
? What is the thread pool for?
For work the operating system can't do in the background by itself: most file functions, `dns.lookup`, `zlib`, and slow crypto such as `scrypt`. It has four threads. `UV_THREADPOOL_SIZE` changes that. Network connections don't need it.
? What is an LTS version?
A version with long support. In a company you use LTS, because you get safe fixes without surprises.
?+ Node, Deno or Bun?
All three run JavaScript on a server. Deno asks for permissions and has tools built in. Bun is quick and brings its own package manager. Node has the biggest community, and nearly every package is tested with it.

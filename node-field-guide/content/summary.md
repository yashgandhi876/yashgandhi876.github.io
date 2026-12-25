Read this the evening before.
## The big picture
- **One thread** runs your JavaScript. Waiting is done by the operating system and by libuv.
- When something is ready, its callback waits in a queue. The **event loop** runs it.
- So never block: no `Sync` functions, no long calculations in a request.
- Express is a row of functions: **middleware**, then a route, then the error handler.
- Keep no state in the process. Then you can start as many copies as you like.
## The order of the loop
| Step | What runs |
|---|---|
| 1 | the main code, from top to bottom |
| 2 | all of `process.nextTick` |
| 3 | all microtasks: `.then`, after `await` |
| 4 | timers, then poll (files, network), then check (`setImmediate`), then close |
| 5 | after each callback in step 4: steps 2 and 3 again |
## Words you must be able to explain
| Word | In one line |
|---|---|
| libuv | gives Node the event loop and a pool of four threads |
| backpressure | the slow side tells the quick side to pause |
| Buffer | a row of bytes |
| middleware | `(req, res, next)`: change, answer, or go on |
| idempotent | doing it twice is the same as once |
| graceful shutdown | take nothing new, finish what is open, then end |
| connection pool | a few open connections that are shared |
| N+1 | one query for the list, one more for each row |
| cache stampede | a key ends, and everybody runs to the database |
| p99 | one of a hundred requests is slower than this |
## Which tool?
| Problem | Tool |
|---|---|
| heavy calculation | worker threads, in a pool |
| another program | `spawn`, `execFile` |
| more requests than one core can do | cluster, PM2, more containers |
| may be done later | a queue |
| a big file | streams with `pipeline` |
| many calls at once | a limit, such as five at a time |
| a value for the whole request | `AsyncLocalStorage` |
## One-line answers
- **Is Node single-threaded?** Your JavaScript is. The waiting and the thread pool aren't.
- **`nextTick` or `setImmediate`?** Right after this code, or in the check step of the round.
- **`exports` or `module.exports`?** The second one is what others get.
- **`npm install` or `npm ci`?** `ci` installs exactly the lock file.
- **`pipe` or `pipeline`?** `pipeline`: it passes on errors and closes everything.
- **`spawn` or `exec`?** Streams without a shell, or a shell and everything at once.
- **Headers already sent?** Two answers. A `return` is missing.
- **How does Express know an error handler?** It has four parameters.
- **What is new in Express 5?** Errors in async functions reach the error handler.
- **401 or 403?** Who are you, or you may not.
- **PUT or PATCH?** Replace all, or change a part.
- **Does CORS protect my server?** No. It is a rule for browsers.
- **Races with one thread?** Yes, at every `await`.
- **Uncaught exception?** Log it, end, and let the platform start again.
## Code to know by heart
```show At most n at a time
async function mapLimit(list, limit, fn) {
  const results = []; let next = 0;
  const worker = async () => {
    while (next < list.length) { const i = next++; results[i] = await fn(list[i]); }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}
```
```show A guard and an error handler
const need = role => (req, res, next) =>
  req.user?.role === role ? next() : res.sendStatus(403);

app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'something went wrong' });
});
```
```show A big file without a full memory
await pipeline(fs.createReadStream('big.csv'), zlib.createGzip(), res);
```

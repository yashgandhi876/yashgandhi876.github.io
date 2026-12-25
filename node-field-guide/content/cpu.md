= One waiter is enough as long as the work is carrying. If someone orders a cake that needs an hour of mixing, you call a baker. In Node the bakers are **worker threads**, and if there are simply too many guests, you open more counters: **processes**.
## See the problem
```node A calculation holds up everybody
import express from 'express';
const app = express();
const fib = n => n < 2 ? n : fib(n - 1) + fib(n - 2);

app.get('/slow', (req, res) => res.json({ result: fib(27) }));
app.get('/hello', (req, res) => res.send('hello'));
app.listen(3000);

const order = [];
await Promise.all(['slow', 'hello'].map(async p => {
  await fetch('http://localhost:3000/' + p);
  order.push(p);
}));
console.log('answered in this order:', order.join(', '));
process.exit();
```
`hello` needs no time at all, and still it has to wait behind `slow`.
## Three ways out
@demo helpers
| | Worker threads | Child process | Cluster |
|---|---|---|---|
| What is it | another thread in the same process | another program | copies of your server |
| Good for | calculations | other programs: ffmpeg, Python | more requests, all cores |
| Memory | own, but can share a part | own | own |
| Speaks through | messages | messages, or text in and out | messages |
| Share a port | no | no | **yes** |
## Worker threads
```real The main thread stays free
// file: main.mjs
import { Worker } from 'node:worker_threads';

const worker = new Worker(new URL('./fib.mjs', import.meta.url), { workerData: 32 });
worker.on('message', n => console.log('result:', n));
worker.on('error', e => console.log('failed:', e.message));
console.log('I am free for other guests');

// file: fib.mjs
import { parentPort, workerData } from 'node:worker_threads';
const fib = n => n < 2 ? n : fib(n - 1) + fib(n - 2);
parentPort.postMessage(fib(workerData));
```
Each worker has its own V8 and its own event loop. Starting one costs some milliseconds and memory. So don't start one per request. Keep a few in a **pool**, for example with the package Piscina, and give them jobs.
Data is **copied** when you send it. For big amounts there is `SharedArrayBuffer`, which both sides can see.
! Worker threads don't make a database query quicker. Waiting is already free in Node. They only help with calculation.
## Child processes
```real Run another program
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const { stdout } = await promisify(execFile)('echo', ['hello from another program']);
console.log(stdout.trim());

const child = spawn('sh', ['-c', 'echo one; sleep 0.1; echo two; exit 3']);
child.stdout.on('data', d => console.log('piece:', d.toString().trim()));
child.on('close', code => console.log('ended with code', code));
```
| Function | Use it when |
|---|---|
| `spawn` | the output is long; you get streams |
| `execFile` | short output, all at once |
| `exec` | you need a shell. Dangerous with text from users |
| `fork` | the other program is also Node, and you want to send messages |
! `exec('convert ' + fileName)` with a name from a user is an open door: `a.png; rm -rf /`. This is **command injection**. Use `execFile` or `spawn` with a list of arguments.
## Cluster: one server per core
One Node process uses one core. A machine with eight cores is mostly asleep. `cluster` starts several copies that share one port.
```real Three copies on one port
import cluster from 'node:cluster';
import http from 'node:http';

if (cluster.isPrimary) {
  let ready = 0;
  for (let i = 0; i < 3; i++) cluster.fork();
  cluster.on('listening', async () => {
    if (++ready < 3) return;
    const seen = new Set();
    for (let i = 0; i < 6; i++) seen.add(await (await fetch('http://localhost:3457', { headers: { connection: 'close' } })).text());
    console.log('different processes answered:', seen.size);
    for (const w of Object.values(cluster.workers)) w.kill();
  });
} else {
  http.createServer((req, res) => res.end(String(process.pid))).listen(3457);
}
```
The copies share **no memory**. A counter or a session in a variable is different in each one. Put shared things into Redis or a database.
In practice many teams don't write this themselves. PM2 does it on one machine. With Kubernetes you start several containers with one process each.
~ “If the event loop is busy with calculation, I move the work to a worker thread or to a queue with its own service. If I only have too many requests, I start more processes, and keep the state outside of them.”
## Or don't do it now
Nobody needs the PDF within the request. Answer “202, we are working on it”, put the job into a **queue** (BullMQ with Redis, or RabbitMQ), and let another process do it. This also survives a restart.
```task c1 | Which tool fits? Fill in `worker`, `spawn`, `cluster`, `queue` or `nothing`.
hint: Waiting needs nothing. Calculation needs a worker. More requests need more processes.
test: eq(value('answers.resize'), 'worker', 'Resize a picture with a JavaScript library, the user waits for it'); eq(value('answers.query'), 'nothing', 'A slow database query'); eq(value('answers.cores'), 'cluster', 'The server uses only one of eight cores'); eq(value('answers.mail'), 'queue', 'Send 10,000 mails, and none may be lost at a restart'); eq(value('answers.ffmpeg'), 'spawn', 'Convert a video with the program ffmpeg')
start:
const answers = {
  resize: '',     // resize a picture with a JavaScript library, the user waits for it
  query: '',      // a slow database query
  cores: '',      // the server uses only one of eight cores
  mail: '',       // send 10,000 mails, and none may be lost at a restart
  ffmpeg: '',     // convert a video with the program ffmpeg
};
sol:
const answers = {
  resize: 'worker',    // calculation: keep it away from the event loop
  query: 'nothing',    // waiting is already free
  cores: 'cluster',    // more processes
  mail: 'queue',       // later, and safe
  ffmpeg: 'spawn',     // another program
};
```
```quiz You start 4 copies with cluster. A visitor logs in, and the session is kept in a normal variable. What happens?
* Sometimes the visitor is logged in, sometimes not | Each copy has its own memory. It depends on who answers.
- It works, cluster shares variables | Processes share no memory.
- All copies crash | They run fine. The state is just in the wrong place.
```
?* How do you handle heavy calculations in Node?
Not in the request on the main thread. Use worker threads with a pool, or a queue with a separate service. Small work can be cut into pieces with `setImmediate`.
?* What is the difference between worker threads and cluster?
Worker threads are threads in one process, for calculation, and can share memory. Cluster makes several processes with their own memory, that share a port, for more requests.
?* What is the difference between `spawn`, `exec` and `fork`?
`spawn` gives you streams, for long output. `exec` runs a shell and collects everything. `fork` starts another Node program with a channel for messages.
? How do you use all cores of a machine?
Several processes: cluster, PM2, or several containers behind a load balancer. The state must be outside, for example in Redis.
? What is command injection?
A user's text ends up in a shell command and adds commands of its own. Use `execFile` or `spawn` with a list, never put texts together for `exec`.
? Do worker threads share variables?
No. Messages are copied. Only a `SharedArrayBuffer` is really shared, and then you need `Atomics` to stay in order.
?+ How many workers should a pool have?
For pure calculation about as many as there are cores: `os.availableParallelism()`. More only make them wait for each other.
?+ What is a zero-downtime restart?
Start new copies one by one, and stop each old one only when it has finished its open requests. PM2 calls it “reload”, Kubernetes “rolling update”.

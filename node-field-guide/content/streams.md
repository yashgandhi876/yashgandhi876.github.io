= Fill a bath with a bucket, or with a hose. The bucket must hold all the water at once. The hose only ever holds a little, and the bath fills from the first second. Streams are hoses for data.
## The problem with the bucket
`fs.readFile` reads the whole file into memory. With a file of 2 GB and ten users, that is 20 GB. A **stream** gives you small pieces (**chunks**), and you work on each one when it arrives.
```node In pieces of 64 KB
const fs = require('node:fs');
fs.writeFileSync('big.log', 'x'.repeat(200_000));

const stream = fs.createReadStream('big.log');
stream.on('data', chunk => console.log('piece with', chunk.length, 'bytes'));
stream.on('end', () => console.log('finished'));
```
## Buffer: bytes without a meaning
A chunk is a **Buffer**: a row of bytes. Only an encoding makes text out of it.
```node One letter is not always one byte
const b = Buffer.from('chai ☕');
console.log(b);
console.log('letters:', 'chai ☕'.length, 'bytes:', b.length);
console.log(b.toString('base64'), b.toString('hex').slice(0, 8));
console.log(b.subarray(0, 6).toString());      // cut through the cup
```
The last line shows a real bug: a chunk may end in the middle of a letter. Set the encoding on the stream (`setEncoding('utf8')`), and Node puts the pieces together correctly.
## Four kinds
| Kind | You can | Examples |
|---|---|---|
| Readable | read from it | a file, a request that comes in |
| Writable | write to it | a file, the answer to a request |
| Duplex | both, independently | a network socket |
| Transform | both: what you write comes out changed | gzip, encryption |
## Connect them with pipeline
```node Read, change, write
import fs from 'node:fs';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
fs.writeFileSync('menu.txt', 'masala tea\nfilter coffee\n');

const shout = new Transform({
  transform(chunk, encoding, done) { done(null, chunk.toString().toUpperCase()); },
});

await pipeline(fs.createReadStream('menu.txt'), shout, fs.createWriteStream('loud.txt'));
console.log(fs.readFileSync('loud.txt', 'utf8'));
```
`a.pipe(b)` is older and does nearly the same. But if `a` fails, `b` stays open: a leak. `pipeline` closes everything and gives you **one** place for errors.
> Use `pipeline`, not `pipe`.
## Backpressure
The source is quick, the target is slow. Where does the data wait in between? In memory, and that grows. **Backpressure** is the signal “stop for a moment”. `write` returns `false` when the target's buffer is full. Then you wait for the event `drain`.
@demo pressure
```node write says: that's enough
import { Writable } from 'node:stream';
import { once } from 'node:events';

const slow = new Writable({
  highWaterMark: 4,                                    // room for 4 bytes
  write(chunk, enc, done) { setTimeout(done, 5); },
});

for (const word of ['tea', 'cup', 'milk']) {
  const go = slow.write(word);
  console.log(word, '→ go on?', go);
  if (!go) { await once(slow, 'drain'); console.log('   drained'); }
}
```
`pipe`, `pipeline` and `for await` do this for you. If you call `write` in a loop, you have to do it yourself.
~ “A stream works with small pieces, so memory stays flat. Backpressure means the slow side can tell the quick side to pause. `pipeline` handles that, and the errors, for me.”
## Read with for await
```node Line by line
import fs from 'node:fs';
fs.writeFileSync('orders.csv', 'tea,2\ncup,1\ntea,3\n');

let rest = '', cups = 0;
for await (const piece of fs.createReadStream('orders.csv', { encoding: 'utf8', highWaterMark: 5 })) {
  const lines = (rest + piece).split('\n');
  rest = lines.pop();                                  // the last line may be cut
  for (const line of lines) if (line.startsWith('tea')) cups += Number(line.split(',')[1]);
}
console.log('cups of tea:', cups);
```
For real files take `readline` or a CSV package. But interviewers like to see that you know the trick with `rest`.
## Streams on the web
A request is a readable stream, an answer a writable one. So a big file goes out without filling the memory: `pipeline(fs.createReadStream('film.mp4'), res, …)`. The person sees the first seconds while the rest is still on its way.
```task s1 | Write a Transform `Mask` that replaces each digit by `*`. Use the class.
hint: class Mask extends Transform { _transform(chunk, enc, done) { done(null, …); } }
test: const M = value('Mask'), m = new M(); const out = []; m.on('data', c => out.push(c.toString())); await wait(() => new Promise(ok => { m.on('end', ok); m.write('card 4111'); m.end(' pin 12'); })); eq(out.join(''), 'card **** pin **', 'For “card 4111” and “ pin 12”')
start:
const { Transform } = require('node:stream');

class Mask extends Transform {

}
sol:
const { Transform } = require('node:stream');

class Mask extends Transform {
  _transform(chunk, encoding, done) {
    done(null, chunk.toString().replace(/\d/g, '*'));
  }
}
```
```task s2 | Write `countLines(file)`: how many lines does the file have? Use a stream, not `readFile`. Each line ends with `\n`.
hint: for await (const chunk of fs.createReadStream(file)) … and count the byte 10, which is \n.
test: fs.writeFileSync('t.txt', 'a line with some words\n'.repeat(9000)); eq(await wait(() => value('countLines')('t.txt')), 9000, 'A file with 9000 lines'); fs.writeFileSync('e.txt', ''); eq(await wait(() => value('countLines')('e.txt')), 0, 'An empty file'); const e = await fails(() => value('countLines')('no.txt')); eq(e?.code, 'ENOENT', 'The error for a file that isn’t there'); not(/readFile/, 'Use a stream.')
start:
const fs = require('node:fs');

async function countLines(file) {
  return fs.readFileSync(file, 'utf8').split('\n').length - 1;
}
sol:
const fs = require('node:fs');

async function countLines(file) {
  let lines = 0;
  for await (const chunk of fs.createReadStream(file)) {
    for (const byte of chunk) if (byte === 10) lines++;
  }
  return lines;
}
```
```task s3 | `writeAll(stream, items)` writes too fast. Wait for `drain` whenever `write` returns false. At the end call `end` and wait until everything is written.
hint: import { once } from 'node:events'. if (!stream.write(x)) await once(stream, 'drain'); then stream.end(); await once(stream, 'finish');
test: const got = []; let most = 0; const w = new stream.Writable({ highWaterMark: 4, write(c, e, cb) { most = Math.max(most, w.writableLength); setTimeout(() => { got.push(c.toString()); cb(); }, 1); } }); await wait(() => value('writeAll')(w, ['aaa', 'bbb', 'ccc', 'ddd', 'eee'])); eq(got, ['aaa', 'bbb', 'ccc', 'ddd', 'eee'], 'What arrived'); ok(most <= 6, `Up to ${most} bytes were waiting in memory. Pause when write returns false.`); ok(w.writableFinished, 'Call end and wait for finish.')
start:
import { once } from 'node:events';

async function writeAll(stream, items) {
  for (const x of items) stream.write(x);
  stream.end();
}
sol:
import { once } from 'node:events';

async function writeAll(stream, items) {
  for (const x of items) {
    if (!stream.write(x)) await once(stream, 'drain');
  }
  stream.end();
  await once(stream, 'finish');
}
```
```quiz You copy 5 GB with readable.on('data', c => writable.write(c)). The disk is slow. What happens?
* The memory grows, maybe until the program dies | Nobody looks at the false from write.
- Node slows the reading down by itself | Only pipe and pipeline do that.
- Data gets lost | Nothing is lost. Everything waits in memory.
```
?* What are streams, and why use them?
They handle data in small pieces instead of all at once. Memory stays flat, and work begins with the first piece. Use them for big files, uploads, downloads and exports.
?* What are the four types of streams?
Readable, Writable, Duplex (both, such as a socket) and Transform (what goes in comes out changed, such as gzip).
?* What is backpressure?
The target is slower than the source. `write()` returns `false` when the buffer has reached `highWaterMark`. The source pauses until `drain`. Without it, the memory fills up.
?* What is the difference between `pipe` and `pipeline`?
Both connect streams and respect backpressure. `pipeline` also passes on errors and closes all streams. With `pipe`, a failed stream can leave the others open.
? What is a Buffer?
A fixed row of bytes outside of the normal JavaScript memory. Files and the network speak bytes. `toString('utf8')` makes text.
? What are flowing and paused mode?
A readable stream starts paused. A `data` listener or `pipe` lets it flow. In paused mode you fetch pieces with `read()`, or with `for await`.
? What is the difference between `finish` and `end`?
`end` belongs to the readable side: nothing more will come. `finish` belongs to the writable side: everything has been handed on.
? How do you send a big file to a client?
`pipeline(fs.createReadStream(path), res)`, or `res.sendFile` in Express. Not `readFile`, because that would load it completely.
?+ What are object mode and highWaterMark?
In object mode a stream carries JavaScript values instead of bytes, for example rows of a database. `highWaterMark` is the level at which it says “enough”: 64 KB by default, or 16 objects.

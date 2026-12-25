= A radio station. It sends, and it doesn't know who is listening. You can switch on, switch off, or listen to only one song. In Node this radio is the **EventEmitter**, and very many things are built on it: servers, streams, processes.
## on, emit, off
```node The station and its listeners
const { EventEmitter } = require('node:events');
const shop = new EventEmitter();

shop.on('order', (tea, cups) => console.log(`kitchen: ${cups} × ${tea}`));
shop.on('order', tea => console.log(`statistics: ${tea}`));
shop.once('order', () => console.log('first order of the day!'));

console.log('someone listened?', shop.emit('order', 'Masala', 2));
shop.emit('order', 'Green', 1);
console.log('someone listened?', shop.emit('closed'));
```
| Method | Does |
|---|---|
| `on(name, fn)` | listen, each time |
| `once(name, fn)` | listen only once |
| `off(name, fn)` | stop, with the **same** function |
| `emit(name, …values)` | send; `true` if someone listened |
> `emit` is **synchronous**. It calls all listeners one after the other, in the order in which they came, and only then goes on.
```node Emit doesn't wait for the loop
const { EventEmitter } = require('node:events');
const e = new EventEmitter();
e.on('x', () => console.log('2 listener'));
console.log('1 before');
e.emit('x');
console.log('3 after');
```
@demo emitter
## The event called error
`error` is special. If nobody listens to it, `emit` throws, and an uncaught error ends the program.
```node Without a listener the program dies
const { EventEmitter } = require('node:events');
const pump = new EventEmitter();

pump.on('error', e => console.log('handled:', e.message));
pump.emit('error', new Error('no water'));

pump.removeAllListeners('error');
pump.emit('error', new Error('no power'));
console.log('you will not see this');
```
! Each server, stream and socket can send `error`. Always give it a listener, or use a helper such as `pipeline` that does it for you.
## Your own class
```node A shop that can speak
import { EventEmitter } from 'node:events';

class Stock extends EventEmitter {
  #count = 3;
  take() {
    this.#count--;
    this.emit('taken', this.#count);
    if (this.#count === 0) this.emit('empty');
  }
}

const cups = new Stock();
cups.on('taken', left => console.log('left:', left));
cups.on('empty', () => console.log('buy new cups!'));
cups.take(); cups.take(); cups.take();
```
The class doesn't know what happens when it is empty: a mail, a log, a red lamp. That is **loose coupling**: the parts know as little as possible about each other.
## Listeners that stay forever
A listener keeps everything it uses in memory. If you add one for each request and never remove it, the memory grows. That is one of the most common **memory leaks**. At the eleventh listener for the same event Node prints a warning.
```real The warning at listener number 11
const { EventEmitter } = require('node:events');
const bus = new EventEmitter();
process.on('warning', w => console.log(w.name, '|', w.message.split('. ')[0]));
for (let i = 0; i < 11; i++) bus.on('news', () => {});
```
The cure is not `setMaxListeners(100)`. Remove listeners with `off`, use `once`, or hand over a `signal`.
## Events and await
```node Wait for one event
import { EventEmitter, once } from 'node:events';
const oven = new EventEmitter();
setTimeout(() => oven.emit('ready', 'bread'), 10);

const [what] = await once(oven, 'ready');
console.log('out of the oven:', what);
```
`once` from `node:events` also rejects if an `error` comes first.
```task e1 | Build your own small `Emitter` with `on`, `off`, `once` and `emit`. `emit` returns whether somebody listened. No `require` of `events`.
hint: A Map from name to an array of functions. once: a wrapper that first calls off and then the function. In emit go through a copy of the array.
test: const E = value('Emitter'), e = new E(), got = []; const f = (a, b) => got.push(['f', a, b]); e.on('x', f); e.on('x', a => got.push(['g', a])); eq(e.emit('x', 1, 2), true, 'emit with listeners'); eq(got, [['f', 1, 2], ['g', 1]], 'The calls'); eq(e.emit('nobody'), false, 'emit without listeners'); e.off('x', f); got.length = 0; e.emit('x', 5); eq(got, [['g', 5]], 'After off')
test: const E = value('Emitter'), e = new E(); let n = 0; e.once('y', () => n++); e.once('y', () => n++); e.emit('y'); e.emit('y'); eq(n, 2, 'Two listeners with once, two times emit'); const h = () => n++; e.once('z', h); e.off('z', h); e.emit('z'); eq(n, 2, 'off must also remove a listener that was added with once')
test: not(/require|import/, 'Build it without a module.')
start:
class Emitter {
  on(name, fn) {}
  off(name, fn) {}
  once(name, fn) {}
  emit(name, ...values) {}
}
sol:
class Emitter {
  #all = new Map();

  on(name, fn) {
    this.#all.set(name, [...(this.#all.get(name) ?? []), fn]);
    return this;
  }

  off(name, fn) {
    this.#all.set(name, (this.#all.get(name) ?? []).filter(f => f !== fn && f.original !== fn));
    return this;
  }

  once(name, fn) {
    const wrapper = (...values) => {
      this.off(name, wrapper);
      fn(...values);
    };
    wrapper.original = fn;
    return this.on(name, wrapper);
  }

  emit(name, ...values) {
    const list = this.#all.get(name) ?? [];
    for (const fn of list) fn(...values);
    return list.length > 0;
  }
}
```
```quiz A listener takes 200 ms to calculate. What does emit do?
* It waits 200 ms | emit calls the listeners directly, one after the other.
- It goes on at once | Only if the listener itself starts something asynchronous.
- It runs the listener in another thread | Events don't make new threads.
```
?* What is an EventEmitter?
A class from `node:events`. Objects send named events with `emit`, and others listen with `on`. Servers, streams and `process` are built on it.
?* Are the listeners called synchronously?
Yes. `emit` calls them in order and waits for each one to return. If a listener should not hold things up, it can start its work with `setImmediate`.
?* What happens with an `error` event that nobody listens to?
Node throws the error. If nothing catches it, the program ends.
? What is the difference between `on` and `once`?
`on` runs each time, `once` only the first time and then removes itself.
? What does “MaxListenersExceededWarning” mean?
More than ten listeners for one event on one object. Usually listeners are added again and again and never removed. Look for the leak before you raise the limit.
? Events or callbacks?
A callback answers one question, once, to one caller. Events are for things that happen many times or that several parts want to know.
? What is the difference between an EventEmitter and a message queue such as Kafka?
An emitter lives in one process and forgets everything. A queue keeps messages, works between many servers and survives a restart.
?+ What if a listener is an async function and fails?
`emit` ignores the promise, so you get an unhandled rejection. Use `try` inside the listener, or `new EventEmitter({ captureRejections: true })`, which sends it to `error`.

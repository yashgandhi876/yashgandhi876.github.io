@group Values and types
?* What data types does JavaScript have?
Seven primitives: string, number, boolean, undefined, null, bigint and symbol. Everything else is an object, including arrays, functions and dates. Primitives are compared by value, objects by address.
?* What is the difference between null, undefined and undeclared?
`undefined`: the variable exists but has no value yet. `null`: somebody set it to “empty” on purpose. Undeclared: the name doesn’t exist, and reading it throws a ReferenceError. `typeof` on an undeclared name is safe and gives `'undefined'`.
?* What is the difference between == and ===?
`===` checks type and value. `==` first converts the types, which gives surprises such as `0 == ''` being true. Use `===`. The usual exception is `x == null`, which means null or undefined.
? What is type coercion?
JavaScript changing a value’s type for you. `'5' + 3` is `'53'` because `+` joins when one side is text, but `'5' - 3` is 2. Convert on purpose with `Number()`, `String()` and `Boolean()` so that readers can see it.
?* Which values are falsy?
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined` and `NaN`. Everything else is truthy, including `[]`, `{}` and `'0'`.
?* Why is 0.1 + 0.2 not equal to 0.3?
Numbers are stored in binary with 64 bits, and 0.1 and 0.2 don’t fit exactly. The tiny errors add up to 0.30000000000000004. For money, count paise or cents as whole numbers. For other cases, check that the difference is very small.
? How do you check for NaN?
`Number.isNaN(x)`. NaN is the only value that is not equal to itself, so `x === NaN` is always false. The older `isNaN(x)` converts first, so `isNaN('abc')` is true even though it is only text.
? How do you check that something is an array?
`Array.isArray(x)`. `typeof []` gives `'object'`, and `instanceof Array` can fail for arrays that come from another frame.
? What is the difference between || and ???
`||` takes the right side for any falsy value, so it also replaces `0` and `''`. `??` takes the right side only for `null` and `undefined`. Use `??` for defaults.
? What does optional chaining do?
`user?.address?.city` stops and gives `undefined` if something before `?.` is null or undefined, instead of throwing. It also works for calls, `save?.()`, and keys, `list?.[0]`. Don’t use it to hide values that should always be there.
? What are template literals and tagged templates?
Text in backticks, with `${ }` for values and real line breaks. A tag is a function placed in front, which receives the text parts and the values separately. Libraries use it for CSS or for safe SQL.
? What is a Symbol for?
A value that is always unique, used as an object key that can’t clash with other names. JavaScript itself uses some, such as `Symbol.iterator`, to let your objects work with `for…of`.
? When do you need BigInt?
For whole numbers above `Number.MAX_SAFE_INTEGER` (about 9 quadrillion), for example large database ids. You can’t mix BigInt and number in one sum, and `JSON.stringify` can’t write it.
@group Scope and closures
?* What is the difference between var, let and const?
`var` belongs to the whole function, is `undefined` before its line and can be declared twice. `let` and `const` belong to the nearest block and throw if you use them too early. `const` can’t be given a new value, but the object inside it can still change.
?* What is hoisting?
Before running a block, the engine registers the names declared in it. Function declarations are ready to call. `var` is `undefined` until its line. `let`, `const` and `class` are known but can’t be used yet. No code is really moved.
?* What is the temporal dead zone?
The time between entering a block and reaching the `let` or `const` line. Using the name in that time throws a ReferenceError. It turns a silent mistake into a loud one.
?* What is a closure? Give a real use.
A function together with the variables around it at the place where it was created. It keeps access to them after the outer function has returned. Uses: private state, `debounce`, `once`, `memoize`, event handlers and React hooks.
?* Why does a var loop with setTimeout print 3 3 3? How do you fix it?
There is one shared `i`, and the loop has finished before any timer runs. With `let`, each round gets its own `i`, so you see 0 1 2. Older fixes: wrap the body in a function that takes `i`, or pass it as an extra argument: `setTimeout(fn, 0, i)`.
? What is lexical scope?
A function sees the names around the place where it was **written**, not where it is called. The engine looks in the inner scope first, then outwards, until it reaches the global scope.
? What is an IIFE?
A function that runs as soon as it is defined: `(() => { … })()`. Before modules, people used it to keep names out of the global scope. Today a block or a module does that.
? Why should you avoid global variables?
Any script can change them, names can clash, tests affect each other, and they are never cleaned from memory. Use modules and pass values in.
? Can closures cause memory leaks?
Yes, if the closure itself stays reachable. A listener or interval that nobody removes keeps everything it uses in memory. Remove listeners, clear timers, and don’t capture large objects without need.
@group Functions and this
?* How is the value of this decided?
By how the function is called. With `new`: the new object. With `call`, `apply` or `bind`: the object you pass. As `obj.fn()`: `obj`. A plain call: `undefined` in strict mode, otherwise the global object. Arrow functions have no `this` of their own and take it from the code around them.
?* How are arrow functions different from normal ones?
No own `this`, `arguments` or `prototype`, and you can’t call them with `new`. They are good for callbacks. Don’t use them as object methods or for `addEventListener` handlers that need `this`.
?* What do call, apply and bind do?
All set `this`. `call` runs the function now with arguments one by one. `apply` runs it now with an array of arguments. `bind` doesn’t run it; it returns a new function whose `this` is fixed.
? What is the difference between a function declaration and a function expression?
A declaration, `function f() {}`, is ready before the code runs, so you can call it above its line. An expression, `const f = function () {}`, exists only once that line has run.
?* What is a higher-order function?
A function that takes a function, returns one, or both. `map`, `filter`, `setTimeout` and `debounce` are examples.
?* What is a pure function, and why does it matter?
Same input, same output, and no changes outside itself. It is easy to test, safe to remember with `memoize`, and safe to run twice. Real programs need some impure code; keep it at the edges.
? What is currying?
Turning `f(a, b)` into `f(a)(b)`. You can fill in some arguments now and the rest later, for example `const addTax = multiply(1.05)`.
? What is the difference between rest and spread?
They look the same, `...`, but do opposite jobs. Rest collects many values into one array, in parameters or destructuring. Spread hands out the items of a list or the fields of an object.
? What is the arguments object?
An array-like list of everything passed to a normal function. It has no array methods, and arrow functions don’t have it. Use rest parameters instead.
? What is memoization?
Remembering the results of a function so that the same input isn’t worked out twice. It suits slow, pure functions. Limit the size of the memory, or it becomes a leak.
? What are the risks of recursion?
Without a way out it overflows the call stack, and even a correct one can fail at a depth of around ten thousand calls. Most engines don’t optimise tail calls, so use a loop or your own stack for very deep data.
@group Objects and arrays
?* What is the difference between a shallow and a deep copy?
A shallow copy, `{ ...obj }`, makes a new outer object but shares the inner ones. A deep copy, `structuredClone(obj)`, copies every level. `structuredClone` can’t copy functions, and objects of your own classes lose their class.
?* Is JavaScript pass-by-value or pass-by-reference?
Always by value, but for an object that value is its address. So a function can change your object, but giving its parameter a new object doesn’t affect yours.
?* What is the difference between map, filter, reduce and forEach?
`map` changes each item and returns a list of the same length. `filter` keeps some items. `reduce` boils the list down to one result. `forEach` returns nothing and is only for side effects.
? What is the difference between slice and splice?
`slice(start, end)` returns a copy of a part and leaves the original alone. `splice(start, count, ...items)` cuts items out of the original, can put others in, and returns what was removed. `toSpliced` does the same on a copy.
? Why does [10, 9, 1].sort() give [1, 10, 9]?
Without a function, `sort` compares items as text, and `'10'` comes before `'9'`. Use `sort((a, b) => a - b)` for numbers. It also changes the original; `toSorted` doesn’t.
? What is the difference between for…in and for…of?
`for…of` gives the **values** of anything iterable, such as an array. `for…in` gives the **keys** of an object as text, including inherited ones. Don’t use `for…in` on arrays.
?* When do you choose a Map over an object?
When keys are not just text, when entries come and go often, when you need the size or a sure order, or when keys come from users. An object is better for a thing with known fields and for JSON.
? What are WeakMap and WeakSet?
Collections that don’t keep their keys alive. If nothing else uses a key object, the garbage collector may remove it with its entry. You can’t loop over them. Use them for private notes about objects that belong to someone else.
? What is the difference between Object.freeze and const?
`const` protects the name: you can’t point it at something else. `Object.freeze` protects the object: you can’t add, change or remove its fields. Freeze is shallow, so inner objects can still change. `Object.seal` allows changes but no new or removed fields.
? How do you compare two objects?
`===` only tells you whether they are the same object. To compare the content, check the keys and values one by one, going into inner objects. `JSON.stringify` works only when the key order is the same and there are no dates, functions or undefined.
? How do you remove duplicates from an array?
`[...new Set(list)]` for simple values. For objects, use a Map with the id as key: `[...new Map(list.map(x => [x.id, x])).values()]`. That keeps the last one for each id.
? How do you check whether an object has a key?
`Object.hasOwn(obj, 'key')` for its own keys. `'key' in obj` also looks up the prototype chain. `obj.key !== undefined` is wrong when the value itself is undefined.
? What are getters, setters and property descriptors?
A getter and a setter are functions that you use like a property. A descriptor holds a property’s hidden settings: `writable`, `enumerable` (does it show up in loops) and `configurable` (may it be removed or redefined).
? What gets lost with JSON.stringify?
Undefined, functions and symbols are left out of objects and become `null` in arrays. Dates become text, `NaN` and `Infinity` become `null`, a Map becomes `{}`. BigInt and circular links throw an error.
@group Prototypes and classes
?* How does prototypal inheritance work?
Every object has a link to another object, its prototype. When a property is missing, the engine looks there, and then at the prototype of the prototype, until it reaches `null`. Shared methods live once on the prototype.
?* What is the difference between prototype and __proto__?
`prototype` is a property of a constructor function: the parent its future objects will get. `__proto__` is an old way to reach the parent an object has now. Use `Object.getPrototypeOf(obj)` instead.
?* What does the new keyword do?
Creates an empty object, links it to the function’s `prototype`, runs the function with `this` set to it, and returns it. If the function returns an object of its own, you get that one instead.
? Are classes just syntactic sugar?
Mostly. They use the same prototypes. But classes also add things of their own: private `#fields`, they must be called with `new`, their code is always strict, and they can’t be used before their line.
? How do you make private data?
With `#name` fields in a class, which nothing outside can read, or with a closure. A leading underscore, `_name`, is only a polite request.
? What are static members for?
They belong to the class, not to each object. Use them for helpers such as `Date.now()`, for factory methods, or for constants.
? How does instanceof work?
It checks whether the constructor’s `prototype` is somewhere in the object’s prototype chain. It can fail for objects from another frame, because that frame has its own `Array` and `Object`.
? Composition or inheritance?
Prefer composition: build a thing from small parts it **has**. Inheritance ties classes closely together, so a change in the parent can break every child. Use it when a thing truly **is** a kind of the other, such as a custom Error.
? Why is it bad to extend built-in prototypes?
Your `Array.prototype.last` could clash with another library or with a future version of the language, and it can appear in `for…in` loops. Write a small function instead. A polyfill for a missing standard feature is the usual exception.
@group Promises and the event loop
?* Explain the event loop.
JavaScript runs one thing at a time on a call stack. When the stack is empty, it runs all microtasks (promise callbacks), then the browser may paint, then it runs one task (timer, click, message), and repeats. Slow work such as network requests happens outside and comes back as a task or a microtask.
?* What is the difference between a microtask and a task?
Microtasks are promise callbacks, code after `await`, and `queueMicrotask`. Tasks are timers, events and messages. The whole microtask queue is emptied after each task, so microtasks come first. Endless microtasks can freeze the page.
?* What is a promise? What are its states?
An object for a result that comes later. It is pending, then fulfilled with a value or rejected with a reason. Once settled, it never changes.
?* What is the difference between Promise.all, allSettled, race and any?
`all`: every one must succeed, and it rejects at the first failure. `allSettled`: waits for all and reports each result. `race`: the first to finish, good or bad. `any`: the first success, and it rejects only if all fail.
? Does Promise.all run things in parallel?
It doesn’t start anything. The promises have already started when you create them; `all` only waits. The network work overlaps, but your JavaScript still runs one piece at a time. If one fails, the others are not cancelled.
?* What does async/await do under the hood?
An `async` function always returns a promise. `await` pauses that function, gives the worker back, and continues in a microtask when the promise is settled. Rejections become exceptions, so `try/catch` works.
?* How do you handle errors in async code?
With `try/catch` around `await`, or with `.catch()` at the end of a chain. Every promise needs an owner: await it, return it or catch it. Otherwise you get an unhandled rejection, which ends a Node process by default.
? What goes wrong with await inside forEach?
`forEach` ignores the promises, so the code after it runs too early and errors get lost. Use `for…of` to go one by one, or `await Promise.all(list.map(fn))` to go together.
? How do you run many requests, but only five at a time?
Start five workers that share one list. Each takes the next item, awaits it, and goes on until the list is empty. Then `await Promise.all(workers)`. It is the “pool” task in this guide.
? How do you cancel a request?
Create an `AbortController`, pass `controller.signal` to `fetch`, and call `controller.abort()`. The fetch rejects with an `AbortError`. For a time limit, use `AbortSignal.timeout(5000)`.
? Is setTimeout exact?
No. The delay is a minimum. The callback waits until the stack and the microtasks are done. Timers nested several levels deep wait at least 4 ms, and browsers slow timers down in background tabs.
? What is callback hell, and how do promises help?
Callbacks nested inside callbacks, with error handling repeated at each level. Promises make a flat chain with one `catch`, and `async/await` makes it read from top to bottom.
? How do you avoid a race condition in a search box?
An old, slow answer may arrive after a new one. Abort the previous request before sending the next, or number the requests and ignore answers that aren’t for the latest. Debounce lowers the number but doesn’t solve the race.
? If JavaScript has one thread, how can it do heavy work?
Give it to a Web Worker (or worker threads in Node). A worker has its own memory and event loop and talks through `postMessage`. It can’t touch the DOM. Or split the work into small pieces so that the page can breathe in between.
@group The browser
?* What are event bubbling and capturing?
An event first travels down from the page to the element (capturing), then back up (bubbling). Listeners run while it bubbles, unless you add them with `{ capture: true }`.
?* What is event delegation?
One listener on a parent handles events for all its children, by looking at `event.target`. It needs less memory and also works for children added later.
? What is the difference between target and currentTarget?
`target` is the element where the event started. `currentTarget` is the element whose listener is running now. With delegation they are usually different.
? What is the difference between preventDefault and stopPropagation?
`preventDefault` stops the browser’s own action, such as sending a form. `stopPropagation` stops the event from reaching other elements. Neither does the other’s job.
?* What is the difference between debounce and throttle?
Debounce waits until calls stop for a while, then runs once: search boxes, autosave. Throttle runs at most once per period: scrolling, dragging.
?* What is the difference between cookies, localStorage and sessionStorage?
Cookies are small (about 4 KB), have an end date and go to the server with requests. `localStorage` (about 5 MB) stays until it is cleared. `sessionStorage` ends with the tab. Scripts can read both storages, but not `HttpOnly` cookies.
? What is the difference between async and defer on a script?
Both download without blocking the page. `async` runs as soon as it arrives, in any order: good for independent scripts such as analytics. `defer` runs in order after the page has been read: good for your app.
? What is the difference between DOMContentLoaded and load?
`DOMContentLoaded` fires when the HTML has been read and deferred scripts have run. `load` fires later, when images and styles have arrived too.
?* What is CORS?
A page may normally read answers only from its own origin: protocol, host and port. With CORS headers a server says which other origins may read its answers. For less simple requests, the browser first asks with an `OPTIONS` request, the preflight. You fix a CORS error on the server.
?* How do you prevent XSS?
Never treat a user’s text as code. Use `textContent`, or a framework that escapes for you. If you must show HTML, clean it with a known library such as DOMPurify. Add a Content-Security-Policy, and keep tokens in `HttpOnly` cookies.
? Does fetch reject on a 404?
No. It rejects only when the request itself fails, for example without a network. Check `response.ok` or `response.status` yourself.
? What is the difference between a reflow and a repaint?
A reflow works out sizes and positions again; a repaint only colours the pixels again. Reflow costs more. Don’t mix reading sizes and writing styles in a loop, and animate `transform` and `opacity`.
? How do you show 10,000 rows without freezing the page?
Put only the visible rows in the page and swap them while scrolling (virtualisation), or show them in pages. If you must add many, build them in a `DocumentFragment` and add them in one go.
@group Modules, memory and modern code
?* What is the difference between ES modules and CommonJS?
ES modules use `import` and `export`, are known before the code runs, give live links and allow tree shaking. CommonJS uses `require` and `module.exports` and loads files while the code runs. New code should use ES modules.
? What is strict mode?
A stricter set of rules, switched on with `'use strict'` and always on in modules and classes. Writing to an undeclared name throws, `this` in a plain call is undefined, and changes to frozen objects throw instead of failing silently.
? What is tree shaking?
A build step that leaves out exports nobody imports. It works because ES imports are fixed before the code runs. Modules that do something just by being imported can get in its way.
?* What are iterators and generators?
An iterator has a `next()` method that returns `{ value, done }`. A generator, `function*`, is the easy way to write one: it pauses at each `yield`. Use them for lazy or endless lists. `for…of` and spread use them behind the scenes.
? What is a Proxy used for?
It stands in front of an object and sees each read, write or delete. Uses: checking values, logging, and noticing changes; Vue’s reactivity is built on it.
?* How does garbage collection work?
The engine starts from the roots, such as globals and the current stack, and marks everything it can reach. The rest is removed. New objects are checked often and old ones less often, because most objects live a short time.
?* What causes memory leaks, and how do you find them?
Forgotten timers and listeners, caches without a limit, and removed elements that are still held somewhere. In DevTools, open the Memory tab, take a heap snapshot, repeat the action a few times, take another one, and compare what grew.
? What is a polyfill?
Code that adds a missing standard feature to an older browser, for example `Array.prototype.at`. It is different from transpiling, which rewrites newer syntax into older syntax.
? How do you make a slow page faster?
Measure first. Then send less JavaScript (code splitting, tree shaking), load images late, cache, and break up tasks longer than 50 ms. Measure again, and look at what users feel: loading, response to a tap, and jumping content.
? What are your favourite newer features?
Pick two you have really used. For example, `toSorted` because it doesn’t change the original, `Object.groupBy` instead of a long reduce, or `structuredClone` instead of the JSON trick. Say what problem each one solved.
? Is JavaScript compiled or interpreted?
Both. Engines first turn the code into bytecode and run it at once. Parts that run often are then compiled to fast machine code while the program runs. This is called just-in-time compilation.
@group Tell me about your work
? Tell me about a hard bug you fixed.
Use four steps: what users saw, how you made it happen again, how you found the cause, and what you changed so that it can’t return. For example: “The search showed old results. I slowed the network in DevTools, saw two answers arrive in the wrong order, and aborted the older request. Then I added a test.” Use your own true story.
? How do you keep JavaScript code easy to change?
Small modules with one job, pure functions where possible, clear names, few shared variables, tests for the important rules, and types with TypeScript or JSDoc. Explain with one example from your own project.
? You don’t know the answer. What do you say?
Say what you do know, then how you would find out: “I haven’t used WeakRef. I know a WeakMap doesn’t keep its keys alive, so I expect something similar. I would check MDN and try it in the console.” Honest and curious beats a guess that sounds sure.

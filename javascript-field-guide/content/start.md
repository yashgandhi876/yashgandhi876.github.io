= Think of a shop. **HTML** is the building: walls, doors, shelves. **CSS** is the paint. **JavaScript** is the shopkeeper: it answers when somebody rings the bell, counts the money and changes the sign on the door.
## Where it runs
A program called an **engine** reads your code and runs it. Chrome and Node.js use an engine called V8, Firefox uses SpiderMonkey, and Safari uses JavaScriptCore.
The language is the same everywhere, but what surrounds it is not:
| Where it runs | What you get there |
|---|---|
| Browser | The page (`document`), clicks, `fetch`, `localStorage` |
| Node.js | Files, network servers, the computer itself |
## Try it here
Almost every code box here has a **Run** button. Press **Edit** to change the code first. Breaking it is the best way to learn, and nothing you do here can harm your computer.
```js Your first program
const shop = 'Tea House';
const cups = 3;
console.log(shop);
console.log(`${cups} cups cost ₹${cups * 20}`);
```
`console.log` prints a value so that you can see it. In a browser, press F12 and open the **Console** to see the same thing on any website.
> A comment after `//` is for people. The engine skips it. In this guide, comments show what each line prints.
## Practice
```quiz `document` works on a website but not in Node.js. Why?
* It belongs to the browser, not to the language | Right. The language is the same, but each place adds its own tools.
- Node.js uses an older JavaScript | Node.js uses V8, the same engine as Chrome.
- You must import it first | There is no page in Node.js, so there is nothing to import.
```
```task receipt | Write a receipt | easy
`receipt(name, cups)` gives back one line of text. A cup costs ₹20.
hint: Use backticks and put the values in `${ }`. Give the text back with return; don’t print it.
after: A template literal can hold any small calculation.
test: check('three cups', receipt('Asha', 3), 'Asha: 3 cups, ₹60'); check('one cup', receipt('Ben', 1), 'Ben: 1 cups, ₹20')
start:
function receipt(name, cups) {
  // give back "Asha: 3 cups, ₹60"
}
sol:
function receipt(name, cups) {
  return `${name}: ${cups} cups, ₹${cups * 20}`;
}
```
?* What is the difference between JavaScript in the browser and in Node.js?
The language is the same. The browser adds the page, events, `fetch` and storage. Node.js adds files, processes and servers, and has no page. Code that uses neither runs in both.
? What is a JavaScript engine?
The program that reads and runs JavaScript, such as V8 in Chrome and Node.js, SpiderMonkey in Firefox or JavaScriptCore in Safari. Around it sits a runtime, which adds timers, the network and the event loop.
?+ Is JavaScript the same as ECMAScript?
ECMAScript is the written standard, with a new edition every June. JavaScript is what the engines build from it. `document` and `setTimeout` are not in that standard; they come from the browser or from Node.js.

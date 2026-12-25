= JSX is like a form letter. Most of it is fixed text. In the gaps you put a name, a whole paragraph, or nothing, depending on the reader.
## The rules of JSX
- Every tag is closed: `<img />`, `<br />`.
- `class` becomes `className`, `for` becomes `htmlFor`, and event names use a capital inside: `onClick`.
- `{ }` takes an **expression**: something with a value. `if` and `for` have no value, so they can't go there.
- `style` takes an object: `style={{ color: 'red' }}`. The outer brackets say “JavaScript”, the inner ones are the object.
## Show something only sometimes
```jsx Three ways to choose
function Status({ stock }) {
  if (stock === 0) return <p className="bad">Sold out</p>;
  return (
    <p>
      {stock < 5 ? 'Only a few left' : 'In stock'}
      {stock < 5 && <b> ({stock})</b>}
    </p>
  );
}

function App() {
  return <><Status stock={0} /><Status stock={3} /><Status stock={40} /></>;
}
```
- `if` with an early `return`: for a completely different result.
- `a ? b : c`: one or the other.
- `a && b`: this or nothing.
`null`, `undefined`, `true` and `false` show nothing. **The number 0 is shown.**
```jsx A famous bug: the lonely zero
function App() {
  const messages = [];
  return (
    <>
      <p>Wrong: {messages.length && <b>You have mail</b>}</p>
      <p>Right: {messages.length > 0 && <b>You have mail</b>}</p>
    </>
  );
}
```
! `0 && …` gives `0`, and React shows it. Compare first: `messages.length > 0 && …`.
## Lists
There is no special loop tag. You use `map` to turn data into elements.
```jsx From data to a list
const products = [
  { id: 1, name: 'Masala Tea', price: 120 },
  { id: 2, name: 'Filter Coffee', price: 250 },
  { id: 3, name: 'Clay Cup', price: 90 },
];

function App() {
  return (
    <ul>
      {products.filter(p => p.price > 100).map(p => (
        <li key={p.id}>{p.name}, ₹{p.price}</li>
      ))}
    </ul>
  );
}
```
Leave the key away, and React complains:
```jsx? A list without keys
function App() {
  return <ul>{['Tea', 'Coffee'].map(name => <li>{name}</li>)}</ul>;
}
```
## Why a list needs keys
The `key` is the name tag of a row. With it, React knows which row is which after you sort, add or delete. Without a good key, React goes by position, and rows get mixed up.
@demo keys
Try the bug yourself. Type something beside Asha, then press the button:
```jsx The index as key: your note jumps to another person
function App() {
  const [names, setNames] = useState(['Asha', 'Bilal']);
  return (
    <>
      <button onClick={() => setNames(['Dev', ...names])}>Add Dev at the top</button>
      {names.map((name, i) => (
        <p key={i}>{name} <input placeholder="a note" /></p>
      ))}
    </>
  );
}
```
> A key comes from the data: an id. It must be **stable** (the same at the next render) and **unique among its neighbours**. The index is only all right for a list that never changes order. Never use `Math.random()`: then every row is new at each render and loses what was typed.
## Events
You hand React a function. React calls it later, with an **event** object.
```jsx Hand over the function, don't call it
function App() {
  const [log, setLog] = useState('nothing yet');
  const greet = name => setLog(`Hello, ${name}`);

  return (
    <>
      <button onClick={() => greet('Asha')}>Greet Asha</button>
      <a href="/away" onClick={e => { e.preventDefault(); setLog('The link was stopped'); }}>A link</a>
      <p>{log}</p>
    </>
  );
}
```
| You write | What happens |
|---|---|
| `onClick={save}` | right: React calls it at a click |
| `onClick={() => save(id)}` | right: use this form to pass a value |
| `onClick={save()}` | wrong: it runs at every render |
`e.preventDefault()` stops what the browser would do, such as following a link. `e.stopPropagation()` stops the event from going up to the parents.
React puts one listener at the root of the page and calls your functions from there. The object you get is a **synthetic event**: a thin cover around the browser's own event (`e.nativeEvent`), which works the same in every browser.
## HTML from outside
React shows a text as a text. If someone types `<script>` into a comment, people see those characters and nothing runs. The one way around it is called `dangerouslySetInnerHTML`, and the name is a warning.
! Use it only with HTML that you have cleaned first, for example with DOMPurify. Otherwise a stranger's script can run on your page. This attack is called **XSS**.
```task j1 | Show the products in a list. Those that cost less than ₹100 get the word `cheap` in a `<b>` after the name. Use a good key.
hint: products.map(p => <li key={p.id}>…</li>), and inside: p.price < 100 && <b>cheap</b>
test: eq(texts('li').map(t => t.replace(/ ?cheap/, '')), ['Masala Tea', 'Clay Cup', 'Sugar'], 'The names'); eq(texts('b'), ['cheap', 'cheap'], 'The word cheap'); eq(text('li:first-child'), 'Masala Tea', 'The first product')
test: quiet(); not(/key=\{(i|index|idx)\}/, 'Use the id as key, not the index.')
start:
const products = [
  { id: 7, name: 'Masala Tea', price: 120 },
  { id: 8, name: 'Clay Cup', price: 90 },
  { id: 9, name: 'Sugar', price: 40 },
];

function App() {
  return <ul></ul>;
}
sol:
const products = [
  { id: 7, name: 'Masala Tea', price: 120 },
  { id: 8, name: 'Clay Cup', price: 90 },
  { id: 9, name: 'Sugar', price: 40 },
];

function App() {
  return (
    <ul>
      {products.map(p => (
        <li key={p.id}>{p.name} {p.price < 100 && <b>cheap</b>}</li>
      ))}
    </ul>
  );
}
```
```task j2 | An empty cart shows a lonely `0`. Repair it: for an empty cart show `Your cart is empty`, otherwise `2 items`.
hint: count > 0 ? … : …
test: eq(text('p'), 'Your cart is empty', 'An empty cart'); await click('Add', 2); eq(text('p'), '2 items', 'After adding two')
start:
function App() {
  const [count, setCount] = useState(0);
  return (
    <>
      <p>{count && `${count} items`}</p>
      <button onClick={() => setCount(count + 1)}>Add</button>
    </>
  );
}
sol:
function App() {
  const [count, setCount] = useState(0);
  return (
    <>
      <p>{count > 0 ? `${count} items` : 'Your cart is empty'}</p>
      <button onClick={() => setCount(count + 1)}>Add</button>
    </>
  );
}
```
```quiz A button has onClick={remove(id)}. What happens?
* remove runs while the page is drawn, before anybody clicks | The brackets call it at once. Write onClick={() => remove(id)}.
- It works at a click | React gets the result of remove(id), not the function.
- JSX doesn't allow it | It is allowed, and that is why the bug is common.
```
?* Why do lists need keys?
So that React can recognise a row again after the list has changed. With the right key it moves the row and keeps its state. Without it, React compares by position, and state such as a typed text can end up in the wrong row.
?* Why is the index a bad key?
The index belongs to the place, not to the thing. Add a row at the top, and every row gets a new key. React then changes all the rows, and their state stays at the old place. It is fine for a fixed list without state.
?* How do you show something conditionally?
An early `return`, `a ? b : c`, or `a && b`. With `&&` the left side should be a real true or false, because a `0` would be shown.
? What is a synthetic event?
React's cover around the browser's event. It behaves the same in all browsers. React listens once at the root and calls your handlers, instead of putting a listener on every element.
? How do you pass an argument to an event handler?
With a small function: `onClick={() => remove(id)}`. Writing `onClick={remove(id)}` would call it while rendering.
? Why can't you write `if` inside the curly brackets?
They take an expression, which has a value. `if` is a statement. Use `? :`, `&&`, or put the `if` before the `return`.
? Does React protect you against XSS?
Mostly. It shows every value as text. The holes are `dangerouslySetInnerHTML`, and links whose address comes from users. Clean such values first.
?+ Do keys have to be unique in the whole app?
No, only among brothers and sisters in the same list. And a component can't read its own key. If it needs the id, pass it as a prop too.
?+ What else can a key do?
Give a component a new key, and React throws the old one away and starts a fresh one. That is a clean way to reset a form: `<Editor key={user.id} />`.

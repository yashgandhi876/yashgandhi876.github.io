= A slow kitchen is not repaired by running faster everywhere. First you look where the time goes. Mostly it is one dish that is cooked again for each table, although nobody has ordered it.
## Measure first
Open the **Profiler** in the React DevTools, record, do the slow thing, stop. You see each component, how long it took and why it rendered. Measure with a production build, because React is slower while you develop.
The usual reasons, in the order in which it pays to look:
1. State is too high in the tree, so a key press renders the whole page.
2. A long list draws thousands of rows.
3. One heavy calculation runs at each render.
4. Too much JavaScript at the start.
## First cure: put the state in the right place
```jsx Typing renders the heavy part. Move the state down, and it doesn't
function Heavy() {
  console.log('heavy part renders');
  return <p>A big chart</p>;
}

function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={e => setQ(e.target.value)} placeholder="type here" />;
}

function App() {
  return <><Search /><Heavy /></>;
}
```
Type something: `Heavy` stays quiet, because the state lives in `Search`. If the state stood in `App`, each key would render the chart. No special tool was needed.
The other trick is `children`. `<Frame><Heavy /></Frame>`: when only `Frame` changes its state, `Heavy` is still the same element from above, and React skips it.
## memo, useMemo, useCallback
| Tool | Remembers | So that |
|---|---|---|
| `memo(Component)` | the last result of a component | it is skipped while its props are the same |
| `useMemo(() => …, [a])` | a value | a heavy calculation doesn't run again, or an object stays the same |
| `useCallback(fn, [a])` | a function | a `memo` child doesn't get a “new” prop |
@demo memo
```jsx memo alone is not enough
const Row = memo(function Row({ name, onBuy }) {
  console.log('row', name);
  return <p>{name} <button onClick={() => onBuy(name)}>Buy</button></p>;
});

function App() {
  const [n, setN] = useState(0);
  const buy = name => console.log('bought', name);

  return <><button onClick={() => setN(n + 1)}>Unrelated: {n}</button><Row name="Tea" onBuy={buy} /></>;
}
```
Press **Unrelated**: the row renders each time, because `buy` is a new function each time. Change it with **Edit** to `useCallback(name => console.log('bought', name), [])`, and the row stays quiet.
`memo` compares each prop with `Object.is`. One new object, array or function among them, and all the work was for nothing.
## The React Compiler does this for you
The **React Compiler** (version 1.0 since October 2025) reads your components while you build, and adds this memory by itself. From this:
```show What you write
function Price({ item, rate }) {
  const total = item.price * rate;
  return <b onClick={() => alert(total)}>{total}</b>;
}
```
it makes something like this (shortened):
```show What the compiler makes of it
function Price({ item, rate }) {
  const $ = _c(5);                 // five places to remember things
  const total = item.price * rate;
  let click, el;
  if ($[0] !== total) { click = () => alert(total); $[0] = total; $[1] = click; }
  else click = $[1];
  if ($[2] !== click || $[3] !== total) { el = <b onClick={click}>{total}</b>; /* and keep it */ }
  else el = $[4];
  return el;
}
```
With the compiler you hardly write `useMemo` and `useCallback` any more. It only works for components that follow the rules: pure, and no changes to old values. It leaves out a component that breaks them. The practice boxes here run **without** the compiler, so that you can see what it saves you.
~ “I measure first. Then I move state down. For new code I rely on the React Compiler, and I use `useMemo` by hand only where I need exact control, for example for a dependency of an effect.”
## Keep typing smooth
Some work is big and can't be avoided. Then let the urgent part go first.
```jsx A slow list, and a field that stays quick
const Slow = memo(function Slow({ q }) {
  const rows = [];
  for (let i = 0; i < 150; i++) rows.push(<SlowRow key={i} text={`${q || 'tea'} ${i}`} />);
  return <div style={{ height: 90, overflow: 'auto' }}>{rows}</div>;
});
function SlowRow({ text }) {
  const end = performance.now() + 1;           // one millisecond of pretend work
  while (performance.now() < end) {}
  return <div>{text}</div>;
}

function App() {
  const [q, setQ] = useState('');
  const late = useDeferredValue(q);
  return (
    <>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="type quickly" />
      <div style={{ opacity: q === late ? 1 : 0.4 }}><Slow q={late} /></div>
    </>
  );
}
```
Now change `<Slow q={late} />` to `<Slow q={q} />` and type again. Each key has to wait for the whole list.
| | `useTransition` | `useDeferredValue` |
|---|---|---|
| You have | the setter | only the value, for example a prop |
| You write | `startTransition(() => setTab(x))` | `const late = useDeferredValue(x)` |
| You also get | `isPending` | compare the two values |
## Long lists and big files
- **Virtual lists.** Draw only the rows on the screen, about 20 of 10,000. Libraries: TanStack Virtual, react-window.
- **Code splitting.** `lazy` for each route, and for heavy parts such as a chart or an editor.
- **Look into your bundle.** One date library can be bigger than your own code.
- **Images** are often the biggest part of a page: the right size, a modern format, `loading="lazy"`.
```task p1 | Typing in the field must not render the rows. Repair it with `memo` and `useCallback`, and leave the state where it is.
hint: const Row = memo(function Row(…) {…}); and in App: const remove = useCallback(id => …, []);
test: logs.length = 0; await type('input', 'a'); await type('input', 'ab'); eq(String(count(/^row/)), '0', 'Rows rendered while typing'); await click('Remove Tea'); eq(texts('li span'), ['Milk'], 'After removing Tea')
test: uses(/memo\(/, 'Use memo.'); uses(/useCallback\(/, 'Use useCallback.')
start:
function Row({ item, onRemove }) {
  console.log('row', item.name);
  return <li><span>{item.name}</span> <button aria-label={'Remove ' + item.name} onClick={() => onRemove(item.id)}>×</button></li>;
}

function App() {
  const [note, setNote] = useState('');
  const [items, setItems] = useState([{ id: 1, name: 'Tea' }, { id: 2, name: 'Milk' }]);
  const remove = id => setItems(items.filter(i => i.id !== id));

  return (
    <>
      <input value={note} onChange={e => setNote(e.target.value)} />
      <ul>{items.map(i => <Row key={i.id} item={i} onRemove={remove} />)}</ul>
    </>
  );
}
sol:
const Row = memo(function Row({ item, onRemove }) {
  console.log('row', item.name);
  return <li><span>{item.name}</span> <button aria-label={'Remove ' + item.name} onClick={() => onRemove(item.id)}>×</button></li>;
});

function App() {
  const [note, setNote] = useState('');
  const [items, setItems] = useState([{ id: 1, name: 'Tea' }, { id: 2, name: 'Milk' }]);
  const remove = useCallback(id => setItems(list => list.filter(i => i.id !== id)), []);

  return (
    <>
      <input value={note} onChange={e => setNote(e.target.value)} />
      <ul>{items.map(i => <Row key={i.id} item={i} onRemove={remove} />)}</ul>
    </>
  );
}
```
```task p2 | The report is calculated again at each key press. Calculate it only when the numbers change.
hint: useMemo(() => report(nums), [nums])
test: await type('input', 'x'); await type('input', 'xy'); eq(String(count(/calculating/)), '1', 'Calculations after typing'); await click('Add 5'); eq(text('p'), 'Sum: 11', 'After adding 5'); eq(String(count(/calculating/)), '2', 'Calculations after a new number')
start:
function report(nums) {
  console.log('calculating');
  return nums.reduce((a, b) => a + b, 0);
}

function App() {
  const [text, setText] = useState('');
  const [nums, setNums] = useState([1, 2, 3]);
  const sum = report(nums);

  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <button onClick={() => setNums([...nums, 5])}>Add 5</button>
      <p>Sum: {sum}</p>
    </>
  );
}
sol:
function report(nums) {
  console.log('calculating');
  return nums.reduce((a, b) => a + b, 0);
}

function App() {
  const [text, setText] = useState('');
  const [nums, setNums] = useState([1, 2, 3]);
  const sum = useMemo(() => report(nums), [nums]);

  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <button onClick={() => setNums([...nums, 5])}>Add 5</button>
      <p>Sum: {sum}</p>
    </>
  );
}
```
```quiz A memo component gets style={{ color: 'red' }}. Its parent renders often. Is the component skipped?
* No | The object is new at each render, so for memo the prop has changed.
- Yes, the colour is the same | memo compares the object itself, not its content.
- Only in production | It is the same there. The React Compiler would keep the object the same, though.
```
?* What is the difference between `useMemo` and `useCallback`?
`useMemo` keeps the **result** of a function, `useCallback` keeps the **function**. `useCallback(fn, d)` is the same as `useMemo(() => fn, d)`.
?* What does `memo` do, and when does it not help?
It skips a component while its props are the same. It doesn't help if a prop is a new object or function each time, or if the state or context inside the component changes. And it costs a comparison each time.
?* How do you find and repair a slow React app?
Measure with the Profiler and a production build. Then: move state down, split big components, keep heavy results, virtual lists, deferred updates, code splitting. Measure again.
?* What does the React Compiler do?
While building, it adds memory to components and hooks, so that results, objects and functions stay the same if nothing they need has changed. You need `useMemo`, `useCallback` and `memo` much less. It needs code that follows the rules of React.
? What is `useTransition` for?
It marks an update as not urgent. React can interrupt it for a key press, and `isPending` lets you show that something is on its way.
? What is a virtual list?
A list that only draws the rows you can see, and moves them while you scroll. The page has 20 rows instead of 10,000.
? Should you wrap everything in `useMemo`?
No. It costs memory and makes code harder to read. Without the compiler, use it for heavy calculations and for values that go to a `memo` child or into a list of dependencies.
? What is the difference between `useDeferredValue` and debounce?
Debounce always waits a fixed time. `useDeferredValue` waits only as long as the device needs, and can be interrupted. It saves rendering, not requests. For fewer requests you still need debounce.
?+ Which numbers does Google look at?
The Core Web Vitals: LCP (when the biggest thing shows), INP (how quickly the page answers a click), CLS (how much things jump).
?+ Can too much context make an app slow?
Yes. Each reader renders at each change. Split the context, keep the value the same, or use a store with selectors.

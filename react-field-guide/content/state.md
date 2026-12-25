= State is like a photo. Each time React draws your component, it gives it a photo of the state at that moment. `setState` does not change the photo in your hand. It asks for a new one.
## A photo for each render
```jsx What does the log say?
function App() {
  const [n, setN] = useState(0);

  function press() {
    setN(n + 1);
    console.log('after setN, n is still', n);
  }

  return <button onClick={press}>n is {n}</button>;
}
```
The number on the button goes up, but the log shows the old one. Inside this one run of the function, `n` is a constant. The new value arrives with the next render.
## Several changes at once
React waits until your event handler has finished, and then renders once for all changes. This is called **batching**. Since React 18 it also works after an `await` and inside `setTimeout`.
@demo queue
```jsx Three times plus one
function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  return (
    <>
      <button onClick={() => { setA(a + 1); setA(a + 1); setA(a + 1); }}>a: {a}</button>
      <button onClick={() => { setB(v => v + 1); setB(v => v + 1); setB(v => v + 1); }}>b: {b}</button>
    </>
  );
}
```
Press each button once. `a` becomes 1: three times you said “make it 0 + 1”. `b` becomes 3: each function gets the result of the one before.
> When the new value depends on the old one, give the setter a function: `setN(n => n + 1)`.
~ “Setting state doesn't change the variable. It asks for a new render, and React groups several requests into one. If I need the latest value, I pass a function to the setter.”
## Never change state in place
React compares the old and the new value with `Object.is`. The same array is the same array, even with one more item in it. Then React does nothing.
```jsx Only one of these buttons works
function App() {
  const [items, setItems] = useState(['tea']);

  return (
    <>
      <button onClick={() => { items.push('sugar'); setItems(items); }}>push</button>
      <button onClick={() => setItems([...items, 'milk'])}>new array</button>
      <p>{items.join(', ')}</p>
    </>
  );
}
```
| You want to | For state, write |
|---|---|
| add | `[...list, x]` |
| delete | `list.filter(i => i.id !== id)` |
| change one | `list.map(i => i.id === id ? { ...i, qty: 2 } : i)` |
| sort | `list.toSorted(…)` or `[...list].sort(…)` |
| change an object | `{ ...user, city: 'Pune' }` |
| change something deep | `{ ...user, address: { ...user.address, city: 'Pune' } }` |
For deep objects the library **Immer** helps: you write normal changes on a draft, and it makes the copy. Redux Toolkit has it inside.
## How to choose your state
- **Don't store what you can calculate.** A total follows from the items. Calculate it while rendering.
- **Don't store the same thing twice.** Keep `selectedId`, not a copy of the selected object.
- **Avoid states that can't be.** `isLoading` and `isError` can both be true by mistake. One `status` can't.
```jsx The total needs no state
function App() {
  const [lines, setLines] = useState([
    { id: 1, name: 'Tea', price: 120, qty: 1 },
    { id: 2, name: 'Cup', price: 90, qty: 2 },
  ]);
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const more = id => setLines(lines.map(l => l.id === id ? { ...l, qty: l.qty + 1 } : l));

  return (
    <>
      {lines.map(l => <p key={l.id}>{l.name} × {l.qty} <button onClick={() => more(l.id)}>+</button></p>)}
      <b>Total: ₹{total}</b>
    </>
  );
}
```
## A slow start value
`useState(readAll())` calls `readAll` at **every** render, and throws the result away after the first. Hand over the function, and it runs once: `useState(readAll)` or `useState(() => readAll('cart'))`.
## State lives at a place in the tree
Two `<Counter />` have two states. React keeps the state as long as the **same component** stays at the **same place**. If another component comes to that place, the state is gone. Chapter 10 shows why.
```task s1 | One press must add three points. Repair it without writing `+ 3`.
hint: Give the setter a function.
test: await click('Goal'); eq(text('p'), 'Points: 3', 'After one press'); await click('Goal'); eq(text('p'), 'Points: 6', 'After two presses'); not(/\+\s*3|\*\s*3/, 'Keep the three calls.')
start:
function App() {
  const [points, setPoints] = useState(0);

  function goal() {
    setPoints(points + 1);
    setPoints(points + 1);
    setPoints(points + 1);
  }

  return <><p>Points: {points}</p><button onClick={goal}>Goal</button></>;
}
sol:
function App() {
  const [points, setPoints] = useState(0);

  function goal() {
    setPoints(p => p + 1);
    setPoints(p => p + 1);
    setPoints(p => p + 1);
  }

  return <><p>Points: {points}</p><button onClick={goal}>Goal</button></>;
}
```
```task s2 | The button `Move to Goa` changes nothing on the page. Repair `move` without changing the old object.
hint: Two levels: copy the user, and copy the address inside.
test: await click('Move to Goa'); eq(text('p'), 'Asha lives in Goa, India', 'After moving'); not(/user\.address\.city\s*=[^=]/, 'Make a copy instead of changing the old object.')
start:
function App() {
  const [user, setUser] = useState({ name: 'Asha', address: { city: 'Pune', country: 'India' } });

  function move() {
    user.address.city = 'Goa';
    setUser(user);
  }

  return (
    <>
      <p>{user.name} lives in {user.address.city}, {user.address.country}</p>
      <button onClick={move}>Move to Goa</button>
    </>
  );
}
sol:
function App() {
  const [user, setUser] = useState({ name: 'Asha', address: { city: 'Pune', country: 'India' } });

  function move() {
    setUser({ ...user, address: { ...user.address, city: 'Goa' } });
  }

  return (
    <>
      <p>{user.name} lives in {user.address.city}, {user.address.country}</p>
      <button onClick={move}>Move to Goa</button>
    </>
  );
}
```
```task s3 | The number of open jobs is sometimes wrong. Remove the state that isn't needed, and calculate the number.
hint: const open = jobs.filter(…).length
test: eq(text('p'), 'Open: 2', 'At the start'); await click('Tea'); eq(text('p'), 'Open: 1', 'After ticking Tea'); await click('Tea'); eq(text('p'), 'Open: 2', 'After ticking Tea again'); not(/setOpen/, 'The number of open jobs needs no state of its own.')
start:
function App() {
  const [jobs, setJobs] = useState([{ id: 1, name: 'Tea', done: false }, { id: 2, name: 'Milk', done: false }]);
  const [open, setOpen] = useState(2);

  function toggle(id) {
    setJobs(jobs.map(j => j.id === id ? { ...j, done: !j.done } : j));
    setOpen(open - 1);
  }

  return (
    <>
      {jobs.map(j => <button key={j.id} className={j.done ? 'on' : ''} onClick={() => toggle(j.id)}>{j.name}</button>)}
      <p>Open: {open}</p>
    </>
  );
}
sol:
function App() {
  const [jobs, setJobs] = useState([{ id: 1, name: 'Tea', done: false }, { id: 2, name: 'Milk', done: false }]);
  const open = jobs.filter(j => !j.done).length;

  function toggle(id) {
    setJobs(jobs.map(j => j.id === id ? { ...j, done: !j.done } : j));
  }

  return (
    <>
      {jobs.map(j => <button key={j.id} className={j.done ? 'on' : ''} onClick={() => toggle(j.id)}>{j.name}</button>)}
      <p>Open: {open}</p>
    </>
  );
}
```
```quiz n is 5. A click runs setN(n + 1) and then setN(v => v * 2). What is n afterwards?
* 12 | First “make it 6”, then the function gets 6 and doubles it.
- 10 | The function gets the result of the call before it, which is 6, not 5.
- 6 | Both calls count. React works through them in order.
```
?* Why does `console.log` after `setState` show the old value?
The variable is a constant of this render. The setter asks React for a new render, and only there you get the new value. If you need it at once, keep it in your own variable first.
?* What is the difference between `setN(n + 1)` and `setN(n => n + 1)`?
The first uses the value from this render. The second gets the newest value, including changes that are already waiting in line. Use the second when the new value depends on the old one.
?* Why must you not change state directly?
React sees a change only if it gets a different object. An array changed in place is still the same array, so React may skip the render. Changing old values also breaks `memo` and makes bugs hard to follow.
?* What is batching?
React collects several state changes and renders once. Since version 18 this also happens in promises, timers and native events. If you really need the page changed at once, there is `flushSync`, but you rarely do.
? What is derived state?
A value you can calculate from props or other state, such as a total. Calculate it while rendering. If you store it, you have to keep two things in step, and one day you forget.
? What does `useState(() => load())` do differently from `useState(load())`?
With the function, `load` runs only for the first render. Without it, it runs every time and the result is thrown away.
? What happens if you set the state to the value it already has?
React compares with `Object.is` and skips the work. It may call your component once more before it stops, but it doesn't go on to the children.
? When do you choose `useReducer` over `useState`?
When several values change together, or when many actions change the same state. All rules then sit in one function that is easy to test. See chapter 7.
?+ Can you call a setter while rendering?
Only in a rare pattern, inside an `if`, to correct the state when a prop has changed. Without the `if` you get “Too many re-renders”. Usually there is a better way: calculate the value, or use a `key`.

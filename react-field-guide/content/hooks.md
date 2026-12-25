= Hooks are sockets in the wall of a component. Plug in “state”, “effect” or “context”, and the component can do more. And you can build your own plug from the ones that exist.
## The two rules
1. Call hooks only at the **top** of a component: not in an `if`, a loop, or after an early `return`.
2. Call them only from components or from other hooks.
Why? React doesn't know the names of your hooks. It has a list for each component and goes by the **order** of the calls: first hook, second hook, third hook.
@demo slots
```jsx! What React says when the order changes
function App() {
  const [n, setN] = useState(0);
  useEffect(() => { setN(1); }, []);
  if (n > 0) {
    const [name] = useState('Asha');
  }
  return <p>{n}</p>;
}
```
The one exception is `use`, which reads a promise or a context. It may stand in an `if`.
## useRef: a pocket that doesn't draw
A **ref** is an object `{ current: … }` that stays the same for the life of the component. Changing it does **not** render.
```jsx A ref for an element, and one for a number
function App() {
  const input = useRef(null);
  const clicks = useRef(0);
  const [, draw] = useState(0);

  return (
    <>
      <input ref={input} placeholder="search" />
      <button onClick={() => { clicks.current++; input.current.focus(); }}>Focus the field</button>
      <button onClick={() => draw(x => x + 1)}>Draw again</button>
      <p>Focused {clicks.current} times</p>
    </>
  );
}
```
Press **Focus the field** a few times: the number stays. It shows up only after **Draw again**. (Reading a ref while rendering, as this example does, is something you should avoid. Here you can see why.)
| | `useState` | `useRef` |
|---|---|---|
| Changing it renders | yes | no |
| Changes | at the next render | at once |
| Use it for | what people see | elements, timer ids, the last value |
Since React 19 a component gets `ref` as a normal prop. Before, it needed `forwardRef`.
## useReducer: all the rules in one place
A **reducer** is a function: old state and an **action** go in, new state comes out.
```jsx A cart with a reducer
function reducer(cart, action) {
  switch (action.type) {
    case 'added': return { ...cart, items: cart.items + 1, total: cart.total + action.price };
    case 'emptied': return { items: 0, total: 0 };
    default: throw new Error('Unknown action: ' + action.type);
  }
}

function App() {
  const [cart, dispatch] = useReducer(reducer, { items: 0, total: 0 });
  return (
    <>
      <button onClick={() => dispatch({ type: 'added', price: 120 })}>Tea</button>
      <button onClick={() => dispatch({ type: 'added', price: 250 })}>Coffee</button>
      <button onClick={() => dispatch({ type: 'emptied' })}>Empty</button>
      <p>{cart.items} items, ₹{cart.total}</p>
    </>
  );
}
```
The component says **what happened**. The reducer knows **what that means**. You can test it without a page. Redux is built on the same idea.
## Your own hooks
When two components need the same behaviour, put it into a function whose name starts with `use`.
```jsx useLocalStorage: a state that survives a reload
function useLocalStorage(key, first) {
  const [value, setValue] = useState(() => JSON.parse(localStorage.getItem(key)) ?? first);
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
    console.log('saved', key, value);
  }, [key, value]);
  return [value, setValue];
}

function App() {
  const [dark, setDark] = useLocalStorage('dark', false);
  return <button onClick={() => setDark(!dark)}>{dark ? 'dark' : 'light'}</button>;
}
```
> A custom hook shares **behaviour**, not state. Two components that call it get two separate states.
The most wanted one in interviews is `useDebounce`: wait until the typing has stopped.
```jsx useDebounce
function useDebounce(value, ms) {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return late;
}

function App() {
  const [text, setText] = useState('');
  const late = useDebounce(text, 500);
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} placeholder="type fast" />
      <p>Now: {text}</p>
      <p>After a pause: {late}</p>
    </>
  );
}
```
Each key starts a new timer and the clean-up stops the old one. Only the last one gets to its end.
## The other hooks in one table
| Hook | For |
|---|---|
| `useMemo`, `useCallback` | keep a value or a function between renders (chapter 11) |
| `useTransition`, `useDeferredValue` | let slow updates wait (chapter 11) |
| `useId` | an id that is the same on server and browser, for `label` and `input` |
| `useSyncExternalStore` | read a store outside React safely; Redux uses it |
| `useImperativeHandle` | choose what a parent can do through your `ref` |
| `useDebugValue` | a label for your hook in the DevTools |
```task k1 | Write the hook `useToggle(start)`. It returns the value and a function that turns it round. Both buttons use it.
hint: const [on, setOn] = useState(start); return [on, () => setOn(v => !v)];
test: eq([btn('Light: off') && 'ok', btn('Fan: on') && 'ok'], ['ok', 'ok'], 'At the start'); await click('Light: off'); btn('Light: on'); btn('Fan: on'); await click('Fan: on'); btn('Fan: off'); btn('Light: on')
test: uses(/function\s+useToggle|const\s+useToggle/, 'Write the function useToggle.')
start:
function App() {
  const light = false;
  const fan = true;
  return (
    <>
      <button>Light: {light ? 'on' : 'off'}</button>
      <button>Fan: {fan ? 'on' : 'off'}</button>
    </>
  );
}
sol:
function useToggle(start) {
  const [on, setOn] = useState(start);
  return [on, () => setOn(v => !v)];
}

function App() {
  const [light, toggleLight] = useToggle(false);
  const [fan, toggleFan] = useToggle(true);
  return (
    <>
      <button onClick={toggleLight}>Light: {light ? 'on' : 'off'}</button>
      <button onClick={toggleFan}>Fan: {fan ? 'on' : 'off'}</button>
    </>
  );
}
```
```task k2 | Finish the reducer: `added` puts a new job at the end, `toggled` turns `done` round, `cleared` removes the finished ones. Don't change the old state.
hint: Spread, map and filter, one for each action.
test: await click('Add milk'); eq(texts('li'), ['tea', 'milk'], 'After adding milk'); await click('Toggle first'); eq(texts('li'), ['tea ✓', 'milk'], 'After ticking the first'); await click('Clear done'); eq(texts('li'), ['milk'], 'After clearing')
test: not(/\.push\(|\.splice\(|\.done\s*=[^=]/, 'Make a new array instead of changing the old one.')
start:
function reducer(jobs, action) {
  switch (action.type) {
    default: return jobs;
  }
}

function App() {
  const [jobs, dispatch] = useReducer(reducer, [{ id: 1, name: 'tea', done: false }]);
  return (
    <>
      <button onClick={() => dispatch({ type: 'added', name: 'milk' })}>Add milk</button>
      <button onClick={() => dispatch({ type: 'toggled', id: jobs[0].id })}>Toggle first</button>
      <button onClick={() => dispatch({ type: 'cleared' })}>Clear done</button>
      <ul>{jobs.map(j => <li key={j.id}>{j.name}{j.done && ' ✓'}</li>)}</ul>
    </>
  );
}
sol:
function reducer(jobs, action) {
  switch (action.type) {
    case 'added': return [...jobs, { id: jobs.length + 1, name: action.name, done: false }];
    case 'toggled': return jobs.map(j => j.id === action.id ? { ...j, done: !j.done } : j);
    case 'cleared': return jobs.filter(j => !j.done);
    default: return jobs;
  }
}

function App() {
  const [jobs, dispatch] = useReducer(reducer, [{ id: 1, name: 'tea', done: false }]);
  return (
    <>
      <button onClick={() => dispatch({ type: 'added', name: 'milk' })}>Add milk</button>
      <button onClick={() => dispatch({ type: 'toggled', id: jobs[0].id })}>Toggle first</button>
      <button onClick={() => dispatch({ type: 'cleared' })}>Clear done</button>
      <ul>{jobs.map(j => <li key={j.id}>{j.name}{j.done && ' ✓'}</li>)}</ul>
    </>
  );
}
```
```task k3 | Write `usePrevious(value)`: it gives the value from the render before. Show `Now 1, before 0` after the first press.
after: The strict lint rules don't like reading a ref while rendering. For a value that people see, many teams keep the old one in state.
hint: Keep it in a ref and write it in an effect: const ref = useRef(); useEffect(() => { ref.current = value; }); return ref.current;
test: await click('+'); eq(text('p'), 'Now 1, before 0', 'After one press'); await click('+'); eq(text('p'), 'Now 2, before 1', 'After two presses'); uses(/usePrevious/, 'Write the hook usePrevious.')
start:
function App() {
  const [n, setN] = useState(0);
  const before = '?';
  return <><p>Now {n}, before {before}</p><button onClick={() => setN(n + 1)}>+</button></>;
}
sol:
function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => { ref.current = value; }, [value]);
  return ref.current;
}

function App() {
  const [n, setN] = useState(0);
  const before = usePrevious(n);
  return <><p>Now {n}, before {before}</p><button onClick={() => setN(n + 1)}>+</button></>;
}
```
```quiz Two components call the same useCounter(). One counts up. What does the other show?
* Its own number, unchanged | Each call makes its own state. Only the behaviour is shared.
- The same number | For a shared number you lift the state, or use context or a store.
- An error | Hooks may be used by as many components as you like.
```
?* What are the rules of hooks, and why do they exist?
Only at the top of a component or of another hook, never in a condition or a loop. React finds a hook's state by the order of the calls. If one call is missing, all later ones get the wrong slot.
?* What is the difference between `useRef` and `useState`?
A change of state renders again, a change of a ref does not. A ref changes at once. Use refs for elements, timer ids and values that people don't see.
?* When do you write a custom hook?
When several components need the same behaviour, or when a component is hard to read because of its effects. Its name starts with `use`, and it may call other hooks. It shares logic, not state.
?* When is `useReducer` better than `useState`?
When one event changes several values, when many events change the same data, or when you want to test the rules without a page.
? Why did React bring hooks in?
With classes, one topic was spread over several lifecycle methods, and shared logic needed wrappers around wrappers. Hooks keep one topic together and are easy to share.
? What is the difference between throttle and debounce?
Debounce waits until it is quiet: good for a search field. Throttle runs at most once in a period: good for scrolling.
? Why must a reducer be pure?
React may call it twice while you develop. With a side effect inside, that would happen twice too. A pure reducer is also easy to test.
? What is `useId` for?
It makes an id that is the same on the server and in the browser. Use it to connect a label to its field. It is not for list keys.
?+ How does `usePrevious` work?
A ref keeps the value. The effect writes the new one **after** the render, so during the render you still read the old one.
?+ Can you call a hook in an event handler?
No. Call the hook at the top and use what it returns in the handler.

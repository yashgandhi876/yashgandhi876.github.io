= A component draws a page. But sometimes it must also keep something outside in step: a clock, a chat connection, the title of the tab. An **effect** is that cable to the outside. Plug it in when the component appears, unplug it when it goes.
## When an effect runs
```jsx Render first, effect after
function App() {
  const [n, setN] = useState(0);
  console.log('1. render');

  useEffect(() => {
    console.log('2. effect: the page is ready');
    document.title = `Pressed ${n} times`;
  }, [n]);

  return <button onClick={() => setN(n + 1)}>Pressed {n} times</button>;
}
```
React calls your component, changes the page, lets the browser paint, and then runs the effect. So an effect never holds up the page.
## The list decides how often
The second argument is the list of values the effect uses: its **dependencies**. After each render React compares the list with the last one.
| You write | It runs |
|---|---|
| no list | after every render |
| `[]` | once, after the first render |
| `[id]` | after the first render, and when `id` is different |
@demo deps
React compares with `Object.is`. An object or a function made while rendering is new each time, so an effect with it in the list runs every time.
> The list is not a choice. Everything from the component that the effect reads must be in it. If it runs too often, change the **code**, not the list. The lint rule `exhaustive-deps` checks this for you.
## Clean up
An effect may return a function. React calls it before the effect runs again, and when the component goes away.
```jsx A chat that connects and disconnects
function Chat({ room }) {
  useEffect(() => {
    console.log('connect to', room);
    return () => console.log('disconnect from', room);
  }, [room]);
  return <p>You are in {room}.</p>;
}

function App() {
  const [room, setRoom] = useState('tea');
  return (
    <>
      <button onClick={() => setRoom('tea')}>tea</button>
      <button onClick={() => setRoom('coffee')}>coffee</button>
      <button onClick={() => setRoom(null)}>leave</button>
      {room && <Chat room={room} />}
    </>
  );
}
```
Press coffee, then leave. Each connect has its disconnect. Without the clean-up you would sit in both rooms: a **memory leak** and double messages.
In `StrictMode`, React plays connect, disconnect, connect at the start, only while you develop. If your app breaks from that, the clean-up is missing.
```jsx What StrictMode does
function Chat() {
  useEffect(() => {
    console.log('connect');
    return () => console.log('disconnect');
  }, []);
  return <p>Chat</p>;
}

function App() {
  return <StrictMode><Chat /></StrictMode>;
}
```
## Old values in an effect
```jsx The clock that stops at 1
function App() {
  const [n, setN] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setN(n + 1), 300);
    return () => clearInterval(id);
  }, []);

  return <p>{n}</p>;
}
```
The function was made in the first render. There `n` was 0, and it stays 0 for this function. So it sets 1 again and again. This is a **stale closure**: a function that still holds an old photo. Use **Edit** and write `setN(v => v + 1)`. Now it needs no `n` from outside.
If an effect has to **read** the newest value but must not start again because of it, use `useEffectEvent` (since React 19.2):
```jsx The newest theme, without connecting again
function Chat({ room, theme }) {
  const onJoin = useEffectEvent(() => console.log(`joined ${room}, theme is ${theme}`));

  useEffect(() => {
    onJoin();
  }, [room]);

  return <p>{room}, {theme}</p>;
}

function App() {
  const [room, setRoom] = useState('tea');
  const [theme, setTheme] = useState('light');
  return (
    <>
      <button onClick={() => setTheme('dark')}>dark theme</button>
      <button onClick={() => setRoom('coffee')}>coffee room</button>
      <Chat room={room} theme={theme} />
    </>
  );
}
```
Changing the theme logs nothing. Changing the room logs with the newest theme.
## You might not need an effect
An effect is only for things **outside React**. These need none:
| You want to | Better |
|---|---|
| calculate something from props or state | calculate it while rendering |
| react to a click | do it in the click handler |
| start fresh for another user | give the component a `key={userId}` |
| tell the parent about a change | call its function in the same handler |
```jsx An effect too many: watch the log
function App() {
  const [items, setItems] = useState([120, 250]);
  const [total, setTotal] = useState(0);
  console.log('render, total is', total);

  useEffect(() => { setTotal(items.reduce((a, b) => a + b, 0)); }, [items]);

  return <p>₹{total} <button onClick={() => setItems([...items, 90])}>add a cup</button></p>;
}
```
Each change renders twice, and the first time with a wrong total. `const total = items.reduce(…)` needs no effect, no second state and no second render.
~ “An effect keeps something outside React in step with my component. If I only calculate or answer a click, I don't use one.”
## useLayoutEffect
It runs **before** the browser paints. Use it only when you measure something on the page and correct it at once, for example the place of a tooltip. Otherwise the user would see it jump. It holds up the page, so the normal choice is `useEffect`.
```task e1 | A stopwatch. It must count up every 100 ms from the start, and stop when `Hide` takes it away. At the moment it stays at 1 and never stops.
hint: Two repairs: a function for the setter, and a clean-up with clearInterval.
test: await sleep(560); const a = +text('p'); ok(a >= 3 && a <= 7, `After half a second the number should be about 5, but it is ${a}.`)
test: uses(/clearInterval/, 'Stop the interval in the clean-up.'); await click('Hide'); ok(!$('p'), 'After Hide the watch should be gone.'); await sleep(150)
start:
function Watch() {
  const [n, setN] = useState(0);
  useEffect(() => {
    setInterval(() => setN(n + 1), 100);
  }, []);
  return <p>{n}</p>;
}

function App() {
  const [show, setShow] = useState(true);
  return <>{show && <Watch />}<button onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></>;
}
sol:
function Watch() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(v => v + 1), 100);
    return () => clearInterval(id);
  }, []);
  return <p>{n}</p>;
}

function App() {
  const [show, setShow] = useState(true);
  return <>{show && <Watch />}<button onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></>;
}
```
```task e2 | Show the search result without an effect and without a second state. The page must stay the same.
hint: Delete useEffect and the state `found`. Then: const found = names.filter(…)
test: eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'At the start'); await type('input', 'a'); eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'With “a”'); await type('input', 'il'); eq(texts('li'), ['Bilal'], 'With “il”')
test: not(/useEffect/, 'There is still an effect.'); not(/setFound/, 'The result needs no state of its own.')
start:
const names = ['Asha', 'Bilal', 'Chitra'];

function App() {
  const [q, setQ] = useState('');
  const [found, setFound] = useState(names);

  useEffect(() => {
    setFound(names.filter(n => n.toLowerCase().includes(q.toLowerCase())));
  }, [q]);

  return (
    <>
      <input value={q} onChange={e => setQ(e.target.value)} />
      <ul>{found.map(n => <li key={n}>{n}</li>)}</ul>
    </>
  );
}
sol:
const names = ['Asha', 'Bilal', 'Chitra'];

function App() {
  const [q, setQ] = useState('');
  const found = names.filter(n => n.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <input value={q} onChange={e => setQ(e.target.value)} />
      <ul>{found.map(n => <li key={n}>{n}</li>)}</ul>
    </>
  );
}
```
```quiz An effect has the list [options], and options = { room } is made while rendering. How often does it run?
* After every render | A new object each time is never “the same”. Put room in the list and make the object inside the effect.
- Only when room changes | React compares the object itself, not what is in it.
- Once | That would be the empty list.
```
?* How do the dependencies of `useEffect` work?
Without a list it runs after every render, with `[]` once, with `[a]` when `a` has changed since the last render. React compares each value with `Object.is`.
?* When does the clean-up function run?
Before the effect runs again, and when the component leaves the page. It gets the values of the render it belongs to. Use it to stop timers, remove listeners, close connections and cancel requests.
?* What is a stale closure?
A function that still sees values from an old render. Typical: a timer started in an effect with `[]`. Cures: the function form of the setter, the right dependencies, or `useEffectEvent`.
?* What is the difference between `useEffect` and `useLayoutEffect`?
`useEffect` runs after the browser has painted. `useLayoutEffect` runs after the DOM has changed but before painting, and holds it up. Use it only to measure and correct the layout.
?* When do you not need an effect?
To calculate from state, to answer a user's action, or to reset a component. Calculate while rendering, use the handler, or a `key`.
? Why does my effect run in an endless loop?
It sets a state that is in its own list, or the list holds an object or function that is new at each render. React stops it with “Maximum update depth exceeded”.
? Why does my effect run twice while I develop?
`StrictMode` mounts, unmounts and mounts again to test your clean-up. Don't work around it. Write the clean-up.
? Can the function you give to `useEffect` be `async`?
No. An async function returns a promise, but React expects nothing or a clean-up function. Write an async function inside and call it.
? In which order do effects of parent and child run?
The child first, then the parent. When a component goes away, the clean-up of the parent runs first.
?+ How do you replace `componentDidMount`?
With `useEffect(…, [])`. But better not think in “once at the start”. Think: which outside thing must be in step with which values?
?+ What does `useEffectEvent` give you?
A function that always sees the newest props and state and doesn't belong in the list. Call it only from effects of the same component.

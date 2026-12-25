= You order tea. Three things can happen: it is on its way, it arrives, or the kitchen says no. A page that shows only the second case leaves people staring at an empty table.
## Load with an effect
The practice page has a small pretend server at `/api/products` and `/api/users`.
```jsx Three states, always
function App() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const stop = new AbortController();
    fetch('/api/products', { signal: stop.signal })
      .then(r => { if (!r.ok) throw new Error('Server says ' + r.status); return r.json(); })
      .then(items => setState({ status: 'ok', items }))
      .catch(e => { if (e.name !== 'AbortError') setState({ status: 'error', text: e.message }); });
    return () => stop.abort();
  }, []);

  if (state.status === 'loading') return <p>Loading…</p>;
  if (state.status === 'error') return <p className="bad">{state.text}</p>;
  return <ul>{state.items.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}
```
Change the address to `/api/broken` with **Edit**, and look at the error.
! `fetch` does not fail for a 404 or a 500. It only fails when there is no answer at all. Always check `r.ok`.
And there is a fourth state that people forget: the answer came, and it is **empty**. Say “Nothing found”.
## The race
You click Asha, then quickly Bilal. Two requests are on the way. If Asha's answer is slower, it arrives last, and the page shows Asha under Bilal's name. This is a **race condition**.
@demo race
```jsx Watch the wrong name win
function User({ id }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    fetch('/api/users/' + id).then(r => r.json()).then(setUser);
  }, [id]);
  return <p>Asked for {id}, showing {user ? user.id + ': ' + user.name : '…'}</p>;
}

function App() {
  const [id, setId] = useState(3);
  return (
    <>
      <button onClick={() => { setId(1); setTimeout(() => setId(2), 50); }}>First 1, then quickly 2</button>
      <User id={id} />
    </>
  );
}
```
The cure is the clean-up. Before the effect runs for the next id, it cancels the old request, or it sets a flag so that the late answer is ignored.
~ “In the clean-up I abort the old request. So the last thing the user asked for always wins, not the last answer that arrives.”
## Why teams use a library
The effect above is right, but it is only the start. Real apps also want: the same data in two places with one request, a memory for the back button, a new try after an error, fresh data when you come back to the tab. **TanStack Query**, **SWR** and **RTK Query** (chapter 14) do this.
Their idea: data from a server is not your state. It is a **copy** that gets old. So they keep a **cache** under a key, show the old copy at once, and fetch a fresh one in the background (**stale while revalidate**).
| | State of your page | Data from the server |
|---|---|---|
| Owner | the browser | the server |
| Can be out of date | no | yes, at any time |
| Examples | open tab, typed text | products, orders |
| Tool | `useState`, Redux | a query library, or the framework |
## Suspense: waiting without ifs
A component can say “I am not ready yet”. The nearest `<Suspense>` above shows its `fallback` until it is. `use` reads a promise and waits for it in this way.
```jsx use and Suspense
const load = () => fetch('/api/products').then(r => r.json());

function List({ promise }) {
  const items = use(promise);
  return <ul>{items.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}

function App() {
  const [promise, setPromise] = useState(load);
  return (
    <>
      <Suspense fallback={<p>Loading…</p>}><List promise={promise} /></Suspense>
      <button onClick={() => setPromise(load())}>Load again</button>
    </>
  );
}
```
! Don't create the promise inside the component that waits for it. Each render would make a new one, and it would wait forever. Create it further up, in a cache, or on the server.
## Error boundaries
If a component throws an error while rendering, React removes the **whole** app from the page. An **error boundary** catches it and shows something else in that part.
```jsx One broken part, the rest lives
class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.log('send this to the team:', error.message); }
  render() {
    return this.state.error ? <p className="bad">This part is broken.</p> : this.props.children;
  }
}

function Reviews() { throw new Error('no reviews'); }

function App() {
  return (
    <>
      <p>Masala Tea, ₹120</p>
      <Boundary><Reviews /></Boundary>
    </>
  );
}
```
This is the one job that still needs a class. Most teams take the small package `react-error-boundary`. It doesn't catch errors in event handlers, in timers or on the server. There you need `try` and `catch`.
```task d1 | Show the user for the chosen id. A late answer must never replace a newer one. Show `Loading…` while waiting, also after a change of the id.
hint: The effect needs [id] and a clean-up that aborts. At the start of the effect, or by giving User a key={id}, go back to “loading”.
test: eq(text('p'), 'Loading…', 'At the start'); await sleep(500); eq(text('p'), 'Asha from Pune', 'User 1')
test: await click('2'); eq(text('p'), 'Loading…', 'Right after choosing 2'); await sleep(250); eq(text('p'), 'Bilal from Delhi', 'User 2'); await click('1'); await sleep(40); await click('3'); await sleep(600); eq(text('p'), 'Chitra from Goa', 'After quickly choosing 1 and then 3')
start:
function User({ id }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch('/api/users/' + id).then(r => r.json()).then(setUser);
  }, [id]);

  return <p>{user ? `${user.name} from ${user.city}` : 'Loading…'}</p>;
}

function App() {
  const [id, setId] = useState(1);
  return <>{[1, 2, 3].map(n => <button key={n} onClick={() => setId(n)}>{n}</button>)}<User id={id} /></>;
}
sol:
function User({ id }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stop = new AbortController();
    fetch('/api/users/' + id, { signal: stop.signal })
      .then(r => r.json())
      .then(setUser)
      .catch(() => {});
    return () => stop.abort();
  }, [id]);

  return <p>{user ? `${user.name} from ${user.city}` : 'Loading…'}</p>;
}

function App() {
  const [id, setId] = useState(1);
  return <>{[1, 2, 3].map(n => <button key={n} onClick={() => setId(n)}>{n}</button>)}<User key={id} id={id} /></>;
}
```
```task d2 | Write the hook `useFetch(url)`. It returns `{ data, error, loading }`. For a bad answer such as a 500, `error` is a text and `data` stays empty.
hint: One state object. Check r.ok and throw an Error yourself.
test: ok(/Good: loading/.test(text()), 'At the start both should say “loading”.'); await sleep(300); eq(texts('p'), ['Good: 4 products', 'Bad: error'], 'After the answers'); uses(/\.ok\b/, 'Check r.ok: fetch does not fail for a 500.')
start:
function useFetch(url) {
  return { data: null, error: null, loading: true };
}

function Line({ name, url }) {
  const { data, error, loading } = useFetch(url);
  return <p>{name}: {loading ? 'loading' : error ? 'error' : `${data.length} products`}</p>;
}

function App() {
  return <><Line name="Good" url="/api/products" /><Line name="Bad" url="/api/broken" /></>;
}
sol:
function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    const stop = new AbortController();
    async function load() {
      try {
        const r = await fetch(url, { signal: stop.signal });
        if (!r.ok) throw new Error('Status ' + r.status);
        setState({ data: await r.json(), error: null, loading: false });
      } catch (e) {
        if (e.name !== 'AbortError') setState({ data: null, error: e.message, loading: false });
      }
    }
    load();
    return () => stop.abort();
  }, [url]);

  return state;
}

function Line({ name, url }) {
  const { data, error, loading } = useFetch(url);
  return <p>{name}: {loading ? 'loading' : error ? 'error' : `${data.length} products`}</p>;
}

function App() {
  return <><Line name="Good" url="/api/products" /><Line name="Bad" url="/api/broken" /></>;
}
```
```quiz fetch('/api/orders') gets a 500 from the server. What happens to the promise?
* It is fulfilled, and r.ok is false | For fetch, any answer is an answer. You have to check it.
- It is rejected, so catch runs | Only when no answer arrives, for example without a network.
- React shows the nearest error boundary | A boundary only sees errors thrown while rendering.
```
?* How do you load data in React?
For learning: `useEffect` with `fetch`, states for loading and error, and an abort in the clean-up. In real apps: a query library such as TanStack Query or RTK Query, or the framework on the server.
?* What is a race condition in an effect, and how do you prevent it?
Two requests run, and the older answer arrives last and overwrites the newer one. In the clean-up, abort the request or set an `ignore` flag.
?* What is an error boundary? What does it not catch?
A component that shows a replacement when something below it throws while rendering. It needs a class with `getDerivedStateFromError`. It doesn't catch event handlers, timers, async code outside rendering, or its own errors.
? What does Suspense do?
It shows a fallback while something below is not ready: code from `lazy`, or data read with `use` or a library that supports it. A plain `fetch` in an effect does not trigger it.
? Why should server data not go into a global store by hand?
You would have to write the cache, reloads, retries and “is it old” yourself. Query libraries do exactly that. The store is for state that belongs to the page.
? How do you avoid a waterfall of requests?
A waterfall is one request waiting for another without need. Start them together, high in the tree or in the router's loader, and don't wait for a child to render before it loads.
? What is the difference between `use(promise)` and `await`?
`await` pauses an async function. A component in the browser can't be async. `use` tells React to pause this component and to show the Suspense fallback in the meantime.
?+ How would you build an endless list?
Watch a small element at the end with `IntersectionObserver`. When it comes into view, load the next page and add it. Keep a page number or a cursor, and stop when a page comes back empty.
?+ What does “stale while revalidate” mean?
Show the old copy at once, and fetch a new one in the background. People see something immediately, and it is corrected a moment later.

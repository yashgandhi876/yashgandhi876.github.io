Read this the evening before.
## The big picture
- A component is a **function**: props and state go in, a description of the page comes out.
- Data goes **down** as props, wishes go **up** by calling functions.
- A change of state asks for a **render**. React compares, then changes the DOM (**commit**).
- State is a **photo** of this render. Never change it in place.
- An effect connects to things **outside** React. For everything else you don't need one.
## Words you must be able to explain
| Word | In one line |
|---|---|
| virtual DOM | the tree of plain objects that React compares |
| reconciliation | comparing: another type builds again, the same type updates, keys match rows |
| Fiber | the engine that can pause and go on |
| batching | many changes, one render |
| stale closure | a function that still sees an old render |
| controlled input | React holds the text |
| lifting state | move it to the common parent |
| hydration | HTML from the server becomes a living app |
| Server Component | its code never reaches the browser |
| transition | an update that may wait |
| reducer | (old state, action) → new state |
| middleware | a station between dispatch and reducer |
## Which hook?
| I need | Hook |
|---|---|
| a value people see | `useState` |
| many values that change together | `useReducer` |
| a value nobody sees, or an element | `useRef` |
| something outside React | `useEffect` |
| to measure before painting | `useLayoutEffect` |
| a value from far above | `useContext` |
| to keep a result or a function | `useMemo`, `useCallback` (or the compiler) |
| to let slow work wait | `useTransition`, `useDeferredValue` |
## One-line answers
- **Why keys?** To recognise a row after sorting, adding or deleting.
- **Why not the index?** It belongs to the place, not to the thing.
- **Why does the log show the old state?** The new value comes with the next render.
- **Why does a child render?** Its parent did. Props don't matter without `memo`.
- **`useMemo` or `useCallback`?** A result, or a function.
- **`useEffect` or `useLayoutEffect`?** After painting, or before.
- **Why does the effect run twice?** StrictMode tests your clean-up, only while developing.
- **Context or Redux?** Changes rarely, or changes often with many readers.
- **Why may I write `state.n++` in a slice?** Immer makes the copy.
- **A 404, and `catch` didn't run?** `fetch` only fails without an answer. Check `r.ok`.
- **Which part still needs a class?** The error boundary.
- **SSR or Server Components?** When the HTML is made, or where the code lives.
## Code to know by heart
```show Load data, without a race
useEffect(() => {
  const stop = new AbortController();
  fetch(`/api/users/${id}`, { signal: stop.signal })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(setUser)
    .catch(e => { if (e.name !== 'AbortError') setError(e.message); });
  return () => stop.abort();
}, [id]);
```
```show useDebounce
function useDebounce(value, ms) {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return late;
}
```
```show A slice, a store, a component
const counter = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: { added(state, action) { state.value += action.payload; } },
});
const store = configureStore({ reducer: { counter: counter.reducer } });

const value = useSelector(s => s.counter.value);
const dispatch = useDispatch();
dispatch(counter.actions.added(5));
```

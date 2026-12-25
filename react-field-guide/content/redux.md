= A bank. Nobody walks into the vault and changes a balance. You fill in a slip: “pay in 500”. The clerk follows fixed rules and writes the new balance. Every slip is kept, so you can always see how a number came about. In Redux the vault is the **store**, the slip is an **action**, and the clerk is the **reducer**.
## The three ideas
1. **One store.** The shared state is in one object.
2. **State is read-only.** The only way to change it is to send an **action**: an object that says what happened.
3. **Changes are made by pure functions.** A **reducer** gets the old state and the action and returns the new state.
@demo loop
```jsx Redux in twelve lines, to see that it is no magic
function makeStore(reducer) {
  let state = reducer(undefined, { type: 'start' });
  const listeners = [];
  return {
    getState: () => state,
    subscribe: fn => listeners.push(fn),
    dispatch: action => { state = reducer(state, action); listeners.forEach(fn => fn()); },
  };
}

const store = makeStore((state = 0, action) => action.type === 'paid in' ? state + action.payload : state);
store.subscribe(() => console.log('balance:', store.getState()));
store.dispatch({ type: 'paid in', payload: 500 });
store.dispatch({ type: 'paid in', payload: 200 });

function App() { return <p>Look at the messages below.</p>; }
```
## Redux Toolkit: how it is written today
**Redux Toolkit** (RTK) is the official way. `createSlice` makes the reducer and the actions together. `configureStore` puts the slices into one store.
```jsx A cart
const cart = createSlice({
  name: 'cart',
  initialState: { lines: [] },
  reducers: {
    added(state, action) {
      const line = state.lines.find(l => l.name === action.payload.name);
      if (line) line.qty++;
      else state.lines.push({ ...action.payload, qty: 1 });
    },
    emptied(state) { state.lines = []; },
  },
});
const { added, emptied } = cart.actions;
const store = configureStore({ reducer: { cart: cart.reducer } });

function Shop() {
  const dispatch = useDispatch();
  return (
    <>
      <button onClick={() => dispatch(added({ name: 'Tea', price: 120 }))}>Tea</button>
      <button onClick={() => dispatch(added({ name: 'Cup', price: 90 }))}>Cup</button>
      <button onClick={() => dispatch(emptied())}>Empty</button>
    </>
  );
}

function Total() {
  const total = useSelector(s => s.cart.lines.reduce((sum, l) => sum + l.price * l.qty, 0));
  return <b>₹{total}</b>;
}

function App() {
  return <Provider store={store}><Shop /><p><Total /></p></Provider>;
}
```
`Shop` and `Total` don't know each other. No props go from one to the other.
| Word | Is |
|---|---|
| `Provider` | gives the store to all components below |
| `useSelector(fn)` | reads a piece, and renders again only if **that piece** changes |
| `useDispatch()` | gives you `dispatch`, to send actions |
| slice | one topic of the state, with its rules |
| action creator | `added(x)` returns `{ type: 'cart/added', payload: x }` |
## “You must not change state”, but `line.qty++`?
Inside `createSlice` works **Immer**. You get a draft, a kind of tracing paper over the state. You write on it, and Immer makes a clean copy with your changes. Parts you don't touch stay the same objects.
```jsx The old state is not touched
const slice = createSlice({
  name: 'user',
  initialState: { name: 'Asha', address: { city: 'Pune' }, tags: ['tea'] },
  reducers: { moved(state, { payload }) { state.address.city = payload; } },
});
const before = slice.getInitialState();
const after = slice.reducer(before, slice.actions.moved('Goa'));
console.log(before.address.city, '→', after.address.city);
console.log('same object?', before === after, '| tags the same?', before.tags === after.tags);

function App() { return <p>Look at the messages below.</p>; }
```
! Either change the draft or return a new value, never both in one reducer. And this works only inside `createSlice` and `createReducer`, not in components.
## Selectors
A **selector** is a function that reads from the state. After each action, `useSelector` calls it and compares the result with `===`.
```jsx? A selector that always returns something new
const store = configureStore({ reducer: { nums: (s = [1, 2, 3, 4], a) => s, clicks: (s = 0, a) => a.type === 'click' ? s + 1 : s } });

function Even() {
  const even = useSelector(s => s.nums.filter(n => n % 2 === 0));
  console.log('Even renders');
  return <p>{even.join(', ')}</p>;
}

function App() {
  return <Provider store={store}><Even /><button onClick={() => store.dispatch({ type: 'click' })}>Something else</button></Provider>;
}
```
`filter` makes a new array each time, so `Even` renders at **every** action in the app. React Redux even warns you. The cure is `createSelector`: it remembers the result as long as its inputs are the same.
```jsx createSelector remembers
const store = configureStore({ reducer: { nums: (s = [1, 2, 3, 4], a) => s, clicks: (s = 0, a) => a.type === 'click' ? s + 1 : s } });
const selectEven = createSelector([s => s.nums], nums => nums.filter(n => n % 2 === 0));

function Even() {
  const even = useSelector(selectEven);
  console.log('Even renders');
  return <p>{even.join(', ')}</p>;
}

function App() {
  return <Provider store={store}><Even /><button onClick={() => store.dispatch({ type: 'click' })}>Something else</button></Provider>;
}
```
## What goes into the store?
- **Yes:** what many far-apart parts need and change: the cart, the user, permissions.
- **No:** what one component needs (an open menu, a typed text). Data from the server is better in a query cache.
- Only plain data: no functions, promises, class objects or DOM elements. Otherwise the history and saving don't work.
- Lists with ids are easier as a table, `{ ids: […], entities: { 7: {…} } }`. This is **normalizing**. `createEntityAdapter` writes it for you.
~ “I use Redux when many parts share state that changes often, and when I want to see how it changed. For server data I use RTK Query or TanStack Query, and for a theme, context is enough.”
```task q1 | Write the slice: `up` adds one, `added` adds the payload, `reset` goes back to 0.
hint: In a reducer you may write state.value += action.payload.
test: await click('+1', 2); eq(text('p'), '2', 'After +1 twice'); await click('+10'); eq(text('p'), '12', 'After +10'); await click('Reset'); eq(text('p'), '0', 'After Reset')
start:
const counter = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: {
    up(state) {},
    added(state, action) {},
    reset(state) {},
  },
});
const { up, added, reset } = counter.actions;
const store = configureStore({ reducer: { counter: counter.reducer } });

function Counter() {
  const value = useSelector(s => s.counter.value);
  const dispatch = useDispatch();
  return (
    <>
      <p>{value}</p>
      <button onClick={() => dispatch(up())}>+1</button>
      <button onClick={() => dispatch(added(10))}>+10</button>
      <button onClick={() => dispatch(reset())}>Reset</button>
    </>
  );
}

function App() { return <Provider store={store}><Counter /></Provider>; }
sol:
const counter = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: {
    up(state) { state.value++; },
    added(state, action) { state.value += action.payload; },
    reset(state) { state.value = 0; },
  },
});
const { up, added, reset } = counter.actions;
const store = configureStore({ reducer: { counter: counter.reducer } });

function Counter() {
  const value = useSelector(s => s.counter.value);
  const dispatch = useDispatch();
  return (
    <>
      <p>{value}</p>
      <button onClick={() => dispatch(up())}>+1</button>
      <button onClick={() => dispatch(added(10))}>+10</button>
      <button onClick={() => dispatch(reset())}>Reset</button>
    </>
  );
}

function App() { return <Provider store={store}><Counter /></Provider>; }
```
```task q2 | Connect the two components to the store. The button adds a wish, and the badge shows how many there are.
hint: useDispatch in AddButton, useSelector(s => s.wishes.length) in Badge.
test: eq(text('b'), '0', 'At the start'); await click('Wish for tea', 2); eq(text('b'), '2', 'After two wishes'); uses(/useSelector\(/, 'Read with useSelector.'); uses(/useDispatch\(/, 'Send with useDispatch.')
start:
const wishes = createSlice({
  name: 'wishes',
  initialState: [],
  reducers: { wished(state, action) { state.push(action.payload); } },
});
const store = configureStore({ reducer: { wishes: wishes.reducer } });

function AddButton() {
  return <button>Wish for tea</button>;
}

function Badge() {
  return <b>0</b>;
}

function App() { return <Provider store={store}><AddButton /><Badge /></Provider>; }
sol:
const wishes = createSlice({
  name: 'wishes',
  initialState: [],
  reducers: { wished(state, action) { state.push(action.payload); } },
});
const store = configureStore({ reducer: { wishes: wishes.reducer } });

function AddButton() {
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(wishes.actions.wished('tea'))}>Wish for tea</button>;
}

function Badge() {
  const count = useSelector(s => s.wishes.length);
  return <b>{count}</b>;
}

function App() { return <Provider store={store}><AddButton /><Badge /></Provider>; }
```
```task q3 | `Cheap` renders at each tick, although its list never changes. Make a selector that remembers.
hint: createSelector([s => s.products], list => list.filter(p => p.price < 100))
test: logs.length = 0; await click('Tick', 3); eq(String(count(/Cheap renders/)), '0', 'Renders of Cheap after three ticks'); eq(text('p'), 'Cup, Sugar', 'The list'); quiet()
start:
const products = [{ name: 'Tea', price: 120 }, { name: 'Cup', price: 90 }, { name: 'Sugar', price: 40 }];
const store = configureStore({
  reducer: { products: (s = products) => s, ticks: (s = 0, a) => a.type === 'tick' ? s + 1 : s },
});

const selectCheap = s => s.products.filter(p => p.price < 100);

function Cheap() {
  const cheap = useSelector(selectCheap);
  console.log('Cheap renders');
  return <p>{cheap.map(p => p.name).join(', ')}</p>;
}

function App() {
  return <Provider store={store}><Cheap /><button onClick={() => store.dispatch({ type: 'tick' })}>Tick</button></Provider>;
}
sol:
const products = [{ name: 'Tea', price: 120 }, { name: 'Cup', price: 90 }, { name: 'Sugar', price: 40 }];
const store = configureStore({
  reducer: { products: (s = products) => s, ticks: (s = 0, a) => a.type === 'tick' ? s + 1 : s },
});

const selectCheap = createSelector([s => s.products], list => list.filter(p => p.price < 100));

function Cheap() {
  const cheap = useSelector(selectCheap);
  console.log('Cheap renders');
  return <p>{cheap.map(p => p.name).join(', ')}</p>;
}

function App() {
  return <Provider store={store}><Cheap /><button onClick={() => store.dispatch({ type: 'tick' })}>Tick</button></Provider>;
}
```
```quiz An action was sent. Which components render again?
* Those whose useSelector returns another value than before | React Redux compares the result of each selector with ===.
- All below the Provider | The Provider's own value, the store, never changes.
- Those that called dispatch | Sending an action doesn't render the sender.
```
?* What are the three principles of Redux?
One source of truth (one store), state is read-only (changes only through actions), and changes are made with pure functions (reducers).
?* Explain the data flow in Redux.
A component dispatches an action. The store calls the reducer with the old state and the action. The reducer returns the new state. The store tells its listeners, each `useSelector` compares its piece, and components with a new piece render.
?* What does Redux Toolkit do better than old Redux?
Less code: `createSlice` makes actions and reducers together, `configureStore` adds thunk, the DevTools and checks for mistakes, and Immer lets you write simple changes. It also brings RTK Query.
?* Why must reducers be pure?
Same state and action must always give the same result. Only then can you replay the history, test simply, and trust the comparison with `===`. Requests, dates and random numbers belong before the dispatch or into middleware.
?* When do you use Redux, and when context?
Context hands a value down, and all readers render at each change: good for theme, language, user. Redux has selectors, middleware and a history: good for shared state that changes often and has many rules.
? How does `useSelector` decide whether to render?
It runs your function after each action and compares with `===`. So return small pieces, or use `createSelector` when you build a new array or object. For small objects there is also `shallowEqual`.
? How can `state.value++` be allowed in a slice?
The state there is an Immer draft. Immer watches your changes and makes a new state. The old one is not touched.
? What does it mean to normalize state?
To keep each thing once, in a table by id, and to refer to it by id. Then a change happens in one place, and finding something is quick.
? What are the alternatives to Redux?
**Zustand** (a small store with hooks), **Jotai** (many small atoms), and context with `useReducer`. For server data: TanStack Query. Redux is strong in big teams, because everyone writes it the same way and the DevTools show each step.
?+ Can two slices react to the same action?
Yes. With `extraReducers` a slice listens to actions of others. Example: `loggedOut` empties the cart and the user.
?+ What did Redux look like before the Toolkit?
Constants for the names, action creators by hand, a big `switch` with spreads, `combineReducers`, and `connect` around the component. Chapter 16 shows how to read it.

= The clerk in the bank only does sums. The clerk never makes phone calls. If something has to be asked first, an assistant in front of the counter does that, and then hands in the right slip. In Redux this assistant is the **middleware**.
## Middleware: between dispatch and reducer
Reducers must be pure, so they can't load anything. **Middleware** stands in between. It sees each action, may do something, and passes it on with `next`.
@demo middleware
```jsx Your own middleware: a log
const logger = store => next => action => {
  console.log('before', store.getState(), action.type);
  const result = next(action);
  console.log('after ', store.getState());
  return result;
};
const store = configureStore({
  reducer: (n = 0, action) => action.type === 'up' ? n + 1 : n,
  middleware: getDefault => getDefault().concat(logger),
});

function App() { return <button onClick={() => store.dispatch({ type: 'up' })}>Up</button>; }
```
Three functions in a row look strange. Each one gets what it needs at another time: the store once, the next station once, and the action each time.
## Thunk: send a function instead of an object
`redux-thunk` is a tiny middleware, and `configureStore` includes it. If you dispatch a **function**, it calls the function with `dispatch` and `getState`.
```jsx A thunk by hand
const store = configureStore({ reducer: { status: (s = 'nothing', a) => a.type === 'status' ? a.payload : s } });

const loadProducts = () => async (dispatch, getState) => {
  dispatch({ type: 'status', payload: 'loading' });
  const r = await fetch('/api/products');
  const items = await r.json();
  dispatch({ type: 'status', payload: `${items.length} products` });
};

function Status() {
  const status = useSelector(s => s.status), dispatch = useDispatch();
  return <><p>{status}</p><button onClick={() => dispatch(loadProducts())}>Load</button></>;
}
function App() { return <Provider store={store}><Status /></Provider>; }
```
## createAsyncThunk: the three states for free
It sends `pending`, and then `fulfilled` or `rejected`. Your slice listens in `extraReducers`.
```jsx Loading, answer, error
const loadProducts = createAsyncThunk('products/load', async (path, { rejectWithValue }) => {
  const r = await fetch(path);
  if (!r.ok) return rejectWithValue('The shop is closed (' + r.status + ')');
  return r.json();
});

const products = createSlice({
  name: 'products',
  initialState: { status: 'idle', items: [], error: null },
  reducers: {},
  extraReducers: builder => builder
    .addCase(loadProducts.pending, s => { s.status = 'loading'; s.error = null; })
    .addCase(loadProducts.fulfilled, (s, a) => { s.status = 'ok'; s.items = a.payload; })
    .addCase(loadProducts.rejected, (s, a) => { s.status = 'failed'; s.error = a.payload; }),
});
const store = configureStore({ reducer: { products: products.reducer } });

function List() {
  const { status, items, error } = useSelector(s => s.products), dispatch = useDispatch();
  return (
    <>
      <button onClick={() => dispatch(loadProducts('/api/products'))}>Load</button>
      <button onClick={() => dispatch(loadProducts('/api/broken'))}>Load from a broken server</button>
      <p className={error ? 'bad' : ''}>{status} {error ?? items.map(p => p.name).join(', ')}</p>
    </>
  );
}
function App() { return <Provider store={store}><List /></Provider>; }
```
## RTK Query: describe the server, get hooks
Most thunks only load and save. **RTK Query** does that for you. You list the endpoints, and it makes a hook for each one. It keeps the answers in a cache, asks only once for the same thing, and knows when an answer is out of date.
```jsx Two components, one request
const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Product'],
  endpoints: b => ({
    products: b.query({ query: () => '/products', providesTags: ['Product'] }),
    addProduct: b.mutation({ query: body => ({ url: '/products', method: 'POST', body }), invalidatesTags: ['Product'] }),
  }),
});
const store = configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: d => d().concat(api.middleware) });

function Count() { const { data } = api.useProductsQuery(); return <b>{data ? data.length : '…'} products</b>; }
function List() {
  const { data, isLoading } = api.useProductsQuery();
  const [add, { isLoading: saving }] = api.useAddProductMutation();
  if (isLoading) return <p>Loading…</p>;
  return (
    <>
      <p>{data.map(p => p.name).join(', ')}</p>
      <button disabled={saving} onClick={() => add({ name: 'Honey', price: 200 })}>Add honey</button>
    </>
  );
}
function App() { return <Provider store={store}><Count /><List /></Provider>; }
```
**Tags** connect reading and writing. A query says “I provide Product”. A mutation says “I make Product out of date”. Then all queries with this tag load again by themselves.
@demo tags
| | `createAsyncThunk` | RTK Query |
|---|---|---|
| Loading and error states | you write them | done |
| Cache, no double requests | you write it | done |
| Load again after a change | you write it | with tags |
| Good for | a process with several steps | nearly all loading and saving |
## Listeners and sagas
Sometimes one action must start another job: “after `loggedOut`, clear the storage”, “wait until the typing stops, then search”. Redux Toolkit has `createListenerMiddleware` for this. In older projects you find **redux-saga** (generator functions with `yield`) or **redux-observable** (RxJS). They are powerful, but few new projects start with them.
```task a1 | Write the middleware `count`: it counts all actions in `window.seen` and passes each one on.
hint: const count = store => next => action => { … return next(action); };
test: window.seen = 0; await click('Up', 3); eq(String(window.seen), '3', 'Counted actions'); eq(text('p'), '3', 'The number on the page')
start:
window.seen = 0;
const count = store => next => action => {
};
const store = configureStore({
  reducer: { n: (n = 0, action) => action.type === 'up' ? n + 1 : n },
  middleware: getDefault => getDefault().concat(count),
});

function Page() {
  const n = useSelector(s => s.n);
  return <><p>{n}</p><button onClick={() => store.dispatch({ type: 'up' })}>Up</button></>;
}
function App() { return <Provider store={store}><Page /></Provider>; }
sol:
window.seen = 0;
const count = store => next => action => {
  window.seen++;
  return next(action);
};
const store = configureStore({
  reducer: { n: (n = 0, action) => action.type === 'up' ? n + 1 : n },
  middleware: getDefault => getDefault().concat(count),
});

function Page() {
  const n = useSelector(s => s.n);
  return <><p>{n}</p><button onClick={() => store.dispatch({ type: 'up' })}>Up</button></>;
}
function App() { return <Provider store={store}><Page /></Provider>; }
```
```task a2 | Handle the three states of `loadUsers`: `loading`, then the number of users, and `failed` when the server has a problem.
hint: extraReducers: b => b.addCase(loadUsers.pending, s => { s.status = 'loading'; }) and so on.
test: await click('Load'); eq(text('p'), 'loading', 'Right after pressing'); await sleep(250); eq(text('p'), 'ok: 3 users', 'After the answer')
test: failNext(1); await click('Load'); eq(text('p'), 'loading', 'The second time'); await sleep(250); eq(text('p'), 'failed', 'When the server has a problem')
start:
const loadUsers = createAsyncThunk('users/load', async () => {
  const r = await fetch('/api/users');
  if (!r.ok) throw new Error('Status ' + r.status);
  return r.json();
});
const users = createSlice({
  name: 'users',
  initialState: { status: 'idle', list: [] },
  reducers: {},
});
const store = configureStore({ reducer: { users: users.reducer } });

function Users() {
  const { status, list } = useSelector(s => s.users), dispatch = useDispatch();
  return <><p>{status === 'ok' ? `ok: ${list.length} users` : status}</p><button onClick={() => dispatch(loadUsers())}>Load</button></>;
}
function App() { return <Provider store={store}><Users /></Provider>; }
sol:
const loadUsers = createAsyncThunk('users/load', async () => {
  const r = await fetch('/api/users');
  if (!r.ok) throw new Error('Status ' + r.status);
  return r.json();
});
const users = createSlice({
  name: 'users',
  initialState: { status: 'idle', list: [] },
  reducers: {},
  extraReducers: b => b
    .addCase(loadUsers.pending, s => { s.status = 'loading'; })
    .addCase(loadUsers.fulfilled, (s, a) => { s.status = 'ok'; s.list = a.payload; })
    .addCase(loadUsers.rejected, s => { s.status = 'failed'; }),
});
const store = configureStore({ reducer: { users: users.reducer } });

function Users() {
  const { status, list } = useSelector(s => s.users), dispatch = useDispatch();
  return <><p>{status === 'ok' ? `ok: ${list.length} users` : status}</p><button onClick={() => dispatch(loadUsers())}>Load</button></>;
}
function App() { return <Provider store={store}><Users /></Provider>; }
```
```task a3 | After adding a user, the list stays old. Make it load again by itself, with tags.
hint: tagTypes: ['User'], then providesTags on the query and invalidatesTags on the mutation.
test: await sleep(250); eq(text('p'), 'Asha, Bilal, Chitra', 'At the start'); await click('Add Dev'); await sleep(500); eq(text('p'), 'Asha, Bilal, Chitra, Dev', 'After adding Dev'); uses(/invalidatesTags/, 'Use tags.')
start:
const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  endpoints: b => ({
    users: b.query({ query: () => '/users' }),
    addUser: b.mutation({ query: body => ({ url: '/users', method: 'POST', body }) }),
  }),
});
const store = configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: d => d().concat(api.middleware) });

function Users() {
  const { data = [] } = api.useUsersQuery();
  const [add] = api.useAddUserMutation();
  return <><p>{data.map(u => u.name).join(', ')}</p><button onClick={() => add({ name: 'Dev' })}>Add Dev</button></>;
}
function App() { return <Provider store={store}><Users /></Provider>; }
sol:
const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['User'],
  endpoints: b => ({
    users: b.query({ query: () => '/users', providesTags: ['User'] }),
    addUser: b.mutation({ query: body => ({ url: '/users', method: 'POST', body }), invalidatesTags: ['User'] }),
  }),
});
const store = configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: d => d().concat(api.middleware) });

function Users() {
  const { data = [] } = api.useUsersQuery();
  const [add] = api.useAddUserMutation();
  return <><p>{data.map(u => u.name).join(', ')}</p><button onClick={() => add({ name: 'Dev' })}>Add Dev</button></>;
}
function App() { return <Provider store={store}><Users /></Provider>; }
```
```quiz Where does a request to the server belong?
* In a thunk or in RTK Query | They stand before the reducer and may wait.
- In the reducer | A reducer must be pure. It can't wait for an answer.
- In the selector | A selector only reads. It runs after every action.
```
?* What is middleware in Redux?
A station between `dispatch` and the reducer. It sees each action and can log it, change it, delay it, stop it or send others. Its form is `store => next => action => …`.
?* What is a thunk?
A function that you dispatch instead of an object. The thunk middleware calls it with `dispatch` and `getState`, so you can wait for something first and then send normal actions.
?* What does `createAsyncThunk` give you?
A thunk that sends `pending`, `fulfilled` and `rejected` by itself. You only write the request, and handle the three in `extraReducers`.
?* What is RTK Query, and how is it different from a thunk?
A tool for loading and caching, inside Redux Toolkit. You describe endpoints and get hooks. It keeps answers, combines equal requests and loads again with tags. With a thunk you write all this yourself.
? What is the difference between thunk and saga?
A thunk is a plain function and enough for most things. A saga uses generators and can cancel, wait and race complex processes, but it is harder to learn. Today the listener middleware covers most of those cases.
? What is the difference between `reducers` and `extraReducers`?
`reducers` makes new actions for this slice. `extraReducers` listens to actions made elsewhere, such as those of a thunk.
? How does RTK Query know when to load again?
Through tags, when the arguments change, by time (`pollingInterval`), or when the window gets the focus again, if you switch that on. An answer that nobody uses is removed after 60 seconds.
? What is the difference between `isLoading` and `isFetching`?
`isLoading` is true only the first time, when there is nothing to show yet. `isFetching` is true at each request, also while the old answer is still shown.
?+ How do you cancel a thunk?
`const job = dispatch(load()); job.abort();`. In the thunk you hand `signal` to `fetch`. In an effect you call `abort` in the clean-up.
?+ RTK Query or TanStack Query?
Both do the same job well. If the app has Redux already, RTK Query fits in, and you see everything in the DevTools. Without Redux, TanStack Query is the usual choice.

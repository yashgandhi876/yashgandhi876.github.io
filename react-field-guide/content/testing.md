= You don't check a kettle by looking at its wires. You fill it, press the switch and see whether the water boils. Good tests do the same: they use the page like a person.
## What to test
> Test what a person can notice: the text, what happens after a click, an error message. Don't test the name of a state or how often a function ran. Then you can rebuild the inside, and the tests stay green.
| Kind | Checks | Tool |
|---|---|---|
| Unit | one function, a reducer, a hook | Vitest or Jest |
| Component | a few components together, in a pretend browser | React Testing Library |
| End to end | the real app in a real browser | Playwright or Cypress |
Most React teams have many component tests, and a few end-to-end tests for the ways that matter most, such as log in and pay.
## Your first test runs here
The box below has the real **React Testing Library** and a small copy of the `test` and `expect` that you know from Vitest and Jest.
```jsx Render, act, expect
function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Pressed {n} times</button>;
}

test('counts the presses', async () => {
  render(<Counter />);

  await userEvent.click(screen.getByRole('button'));

  expect(screen.getByRole('button')).toHaveTextContent('Pressed 1 times');
});

test('starts at zero', () => {
  render(<Counter />);
  expect(screen.getByText('Pressed 0 times')).toBeInTheDocument();
});
```
Each test has three steps: **arrange** (render), **act** (click), **assert** (compare). Change `n + 1` to `n + 2` with **Edit** and watch a test fail.
## How to find something
Look for it the way a person does, also a person with a screen reader. Take the first one that works:
1. `getByRole('button', { name: 'Buy' })`
2. `getByLabelText('Email')` for form fields
3. `getByText('Your cart is empty')`
4. `getByTestId('chart')` only if nothing else helps
| Starts with | Nothing there | Waits |
|---|---|---|
| `getBy…` | throws an error | no |
| `queryBy…` | gives `null`; use it to check that something is **not** there | no |
| `findBy…` | throws after a second | **yes**; use it after loading |
## Things that take time
```jsx A fake server and findBy
function List({ load }) {
  const [items, setItems] = useState(null);
  useEffect(() => { load().then(setItems); }, [load]);
  return items ? <ul>{items.map(i => <li key={i}>{i}</li>)}</ul> : <p>Loading…</p>;
}

test('shows the products after loading', async () => {
  const load = vi.fn(() => Promise.resolve(['Tea', 'Coffee']));
  render(<List load={load} />);

  expect(screen.getByText('Loading…')).toBeInTheDocument();
  expect(await screen.findByText('Tea')).toBeInTheDocument();
  expect(screen.queryByText('Loading…')).toBeNull();
  expect(load).toHaveBeenCalledTimes(1);
});
```
`vi.fn()` makes a **mock**: a stand-in that remembers its calls. For whole requests, **MSW** (Mock Service Worker) answers in place of the server, and your code uses `fetch` as always.
React must finish its work before you look at the page. That is what **act** does. Testing Library calls it for you. If you see the warning “not wrapped in act”, something still changed after your test looked away. Wait for it with `findBy`.
## Test the rules without a page
```jsx A reducer is the easiest thing to test
const cart = createSlice({
  name: 'cart',
  initialState: [],
  reducers: {
    added(state, { payload }) {
      const line = state.find(l => l.name === payload);
      if (line) line.qty++; else state.push({ name: payload, qty: 1 });
    },
  },
});

test('the same product twice is one line', () => {
  let state = cart.reducer(undefined, cart.actions.added('Tea'));
  state = cart.reducer(state, cart.actions.added('Tea'));
  expect(state).toEqual([{ name: 'Tea', qty: 2 }]);
});
```
For connected components, make a real store in the test and put a `Provider` around them. Redux itself recommends this. Don't fake `useSelector`.
```task t1 | Write a test for `Like`: after one click the button says `♥ 1`. The check also puts a bug into the component, and then your test must fail.
hint: render(<Like />); await userEvent.click(screen.getByRole('button')); expect(screen.getByRole('button')).toHaveTextContent('♥ 1');
test: const r = results(); ok(r.length > 0 && r.every(x => x.ok), 'Your test fails: ' + (r.find(x => !x.ok)?.text ?? 'there is none'))
test: const bug = await withBug('n + 1', 'n'); ok(bug.some(x => !x.ok), 'I broke the component, so that a click does nothing. Your test did not notice.')
start:
function Like() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>♥ {n}</button>;
}

test('one click gives one like', async () => {

});
sol:
function Like() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>♥ {n}</button>;
}

test('one click gives one like', async () => {
  render(<Like />);
  await userEvent.click(screen.getByRole('button'));
  expect(screen.getByRole('button')).toHaveTextContent('♥ 1');
});
```
```task t2 | Test the login form: with a name, `onLogin` is called with it. Without one, it is not called, and `Please enter a name` appears. Write two tests.
hint: const onLogin = vi.fn(); await userEvent.type(screen.getByLabelText('Name'), 'Asha'); expect(onLogin).toHaveBeenCalledWith('Asha'); and expect(onLogin).not.toHaveBeenCalled();
test: const r = results(); ok(r.length >= 2, 'Write two tests.'); ok(r.every(x => x.ok), 'A test fails: ' + r.find(x => !x.ok)?.text)
test: const a = await withBug('onLogin(name)', "onLogin('')"); ok(a.some(x => !x.ok), 'I broke it: onLogin gets an empty name. No test noticed.')
test: const b = await withBug("setError('Please enter a name')", "setError('')"); ok(b.some(x => !x.ok), 'I took the error message away. No test noticed.')
start:
function Login({ onLogin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const go = () => name ? onLogin(name) : setError('Please enter a name');
  return (
    <>
      <label>Name <input value={name} onChange={e => setName(e.target.value)} /></label>
      <button onClick={go}>Log in</button>
      <p>{error}</p>
    </>
  );
}

test('calls onLogin with the name', async () => {

});
sol:
function Login({ onLogin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const go = () => name ? onLogin(name) : setError('Please enter a name');
  return (
    <>
      <label>Name <input value={name} onChange={e => setName(e.target.value)} /></label>
      <button onClick={go}>Log in</button>
      <p>{error}</p>
    </>
  );
}

test('calls onLogin with the name', async () => {
  const onLogin = vi.fn();
  render(<Login onLogin={onLogin} />);
  await userEvent.type(screen.getByLabelText('Name'), 'Asha');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(onLogin).toHaveBeenCalledWith('Asha');
});

test('asks for a name', async () => {
  const onLogin = vi.fn();
  render(<Login onLogin={onLogin} />);
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(onLogin).not.toHaveBeenCalled();
  expect(screen.getByText('Please enter a name')).toBeInTheDocument();
});
```
```quiz You want to check that an error message is not on the page. Which one fits?
* queryByText | It gives null when nothing is there, and you can expect that.
- getByText | It throws an error when it finds nothing, so your test stops.
- findByText | It waits a second and then throws.
```
?* How do you test a React component?
With React Testing Library: render it, use it like a person (`userEvent`), and check what is on the page. I look for elements by role, label or text, not by class names.
?* What is the difference between `getBy`, `queryBy` and `findBy`?
`getBy` throws if there is nothing, `queryBy` gives `null`, and `findBy` waits for it. So: `getBy` normally, `queryBy` for “is not there”, `findBy` after loading.
? What is the difference between `fireEvent` and `userEvent`?
`fireEvent` sends one single event. `userEvent` does what a browser does for a real action: focus, key down, input, key up. Prefer `userEvent`.
? What does `act` do?
It makes sure that React has finished all updates and effects before you look. Testing Library calls it for you.
? How do you test a component that loads data?
Replace the server: MSW for requests, or a fake function as a prop. Then `await screen.findBy…`. Also test the error and the empty answer.
? How do you test a custom hook?
Through a component that uses it, or with `renderHook` from Testing Library. A small component is often clearer.
? What are snapshot tests, and what is the catch?
They save the output and compare it next time. They break at each small change, and people then accept the new one without reading it. Use them rarely and keep them small.
?+ How much coverage do you want?
The number alone says little. I want the important ways and the known bugs covered. A test must be able to fail when the thing breaks.
?+ How do you test a component that uses Redux?
Render it with a real store that has a start state, inside a `Provider`. Click, and check the page.

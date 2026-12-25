= Old houses have other switches, but the light works the same way. Much React code in companies is from before hooks (2019). If you can read it, you are useful from the first day.
## A class component
```jsx The same counter as a class
class Counter extends Component {
  constructor(props) {
    super(props);
    this.state = { n: props.start };
    this.up = this.up.bind(this);
  }

  up() {
    this.setState(old => ({ n: old.n + this.props.step }));
  }

  render() {
    return <button onClick={this.up}>{this.state.n}</button>;
  }
}

function App() { return <Counter start={5} step={2} />; }
```
| Class | Function |
|---|---|
| `this.props.name` | `{ name }` as a parameter |
| `this.state`, `this.setState({ n })` | `useState` |
| `setState` **merges** the object into the old state | the setter **replaces** the value |
| `this.up.bind(this)` | not needed |
| lifecycle methods | `useEffect` |
| `static contextType` | `useContext` |
**Why `bind`?** When React calls `up` later, `this` is `undefined`. `bind` ties the method to the object. An arrow function as a field, `up = () => { … }`, does the same.
## The lifecycle
@demo life
| Method | When | Today |
|---|---|---|
| `componentDidMount` | once, when the page is ready | `useEffect(…, [])` |
| `componentDidUpdate(oldProps, oldState)` | after each later update | `useEffect(…, [value])` |
| `componentWillUnmount` | just before it goes | the clean-up function |
| `shouldComponentUpdate` | “do I need to render?” | `memo` |
| `getDerivedStateFromError`, `componentDidCatch` | an error below | still a class |
```jsx Subscribe, compare, clean up
class Chat extends Component {
  componentDidMount() { console.log('connect', this.props.room); }
  componentDidUpdate(old) {
    if (old.room !== this.props.room) console.log('leave', old.room, 'and connect', this.props.room);
  }
  componentWillUnmount() { console.log('disconnect', this.props.room); }
  render() { return <p>{this.props.room}</p>; }
}

function App() {
  const [room, setRoom] = useState('tea');
  return <><button onClick={() => setRoom('coffee')}>coffee</button><button onClick={() => setRoom(null)}>leave</button>{room && <Chat room={room} />}</>;
}
```
See how one topic, “stay connected”, is spread over three methods? With `useEffect` it is one place. That is the main reason for hooks.
! In `componentDidUpdate`, always compare before you call `setState`. Otherwise it goes round without end.
`componentWillMount`, `componentWillReceiveProps` and `componentWillUpdate` are outdated. You may see them with `UNSAFE_` in front.
## Sharing logic before hooks
**Higher-order component (HOC):** a function that takes a component and returns a new one with something added. `connect` from Redux and `withRouter` are HOCs.
```jsx A HOC and a render prop
function withUser(Inner) {
  return function WithUser(props) { return <Inner {...props} user="Asha" />; };
}
const Hello = withUser(({ user, word }) => <p>{word}, {user}</p>);

function Mouse({ render }) {
  const [x, setX] = useState(0);
  return <div className="card" onMouseMove={e => setX(e.clientX)}>{render(x)}</div>;
}

function App() {
  return <><Hello word="Good morning" /><Mouse render={x => <p>Mouse at {x}</p>} /></>;
}
```
**Render prop:** a component gets a function and asks it what to draw. Both ways lead to wrappers around wrappers. A custom hook does the same without any wrapper.
## Old Redux with connect
```jsx connect, mapState and mapDispatch
const ADD = 'ADD';
const add = n => ({ type: ADD, payload: n });
function reducer(state = { n: 0 }, action) {
  switch (action.type) {
    case ADD: return { ...state, n: state.n + action.payload };
    default: return state;
  }
}
const store = configureStore({ reducer });

const Plain = ({ n, add }) => <button onClick={() => add(5)}>{n}</button>;
const mapState = state => ({ n: state.n });
const Counter = connect(mapState, { add })(Plain);

function App() { return <Provider store={store}><Counter /></Provider>; }
```
`mapState` is today's `useSelector`, and the second argument is today's `useDispatch`.
## What came and went
| You see | Means |
|---|---|
| `ReactDOM.render(…)` | before 18. Today `createRoot(…).render(…)`. Removed in 19 |
| `PropTypes` | checks of props while running. React 19 ignores them. Today: TypeScript |
| `defaultProps` | for functions gone in 19. Write `{ size = 'M' }` |
| `forwardRef` | not needed since 19: `ref` is a normal prop |
| `<Theme.Provider>` | since 19 also `<Theme>` |
| `ref="name"` as a text | removed in 19. Use `useRef` |
| `PureComponent` | a class with a built-in `memo` |
| `import React from 'react'` in each file | needed before the new JSX of version 17 |
```show The versions in one minute
16.8  2019  hooks
17    2020  no big news, easier updates
18    2022  createRoot, concurrent rendering, batching everywhere, transitions
19    2024  Actions, use, ref as a prop, Server Components stable
19.2  2025  Activity, useEffectEvent; React Compiler 1.0 in the same month
19.3  2026  ViewTransition, refs on fragments
```
```task o1 | Turn the class into a function with hooks. It must behave the same, also the log.
hint: useState for the number, useEffect with a clean-up for the log.
test: eq(text('p'), 'Count: 0', 'At the start'); await click('Up', 2); eq(text('p'), 'Count: 2', 'After two presses'); await click('Remove'); eq(logs, ['hello', 'goodbye'], 'The log')
test: not(/\bclass\s+\w+/, 'There is still a class.'); not(/\bthis\./, 'There is still a “this”.')
start:
class Counter extends Component {
  state = { n: 0 };
  componentDidMount() { console.log('hello'); }
  componentWillUnmount() { console.log('goodbye'); }
  render() {
    return (
      <>
        <p>Count: {this.state.n}</p>
        <button onClick={() => this.setState({ n: this.state.n + 1 })}>Up</button>
      </>
    );
  }
}

function App() {
  const [show, setShow] = useState(true);
  return <>{show && <Counter />}<button onClick={() => setShow(false)}>Remove</button></>;
}
sol:
function Counter() {
  const [n, setN] = useState(0);

  useEffect(() => {
    console.log('hello');
    return () => console.log('goodbye');
  }, []);

  return (
    <>
      <p>Count: {n}</p>
      <button onClick={() => setN(n + 1)}>Up</button>
    </>
  );
}

function App() {
  const [show, setShow] = useState(true);
  return <>{show && <Counter />}<button onClick={() => setShow(false)}>Remove</button></>;
}
```
```task o2 | Replace the HOC `withWidth` with a hook `useWidth`. The page must stay the same.
hint: function useWidth() { const [w, setW] = useState(300); return [w, setW]; } or return the number and a function.
test: eq(text('p'), 'small', 'At the start'); await click('Wider'); eq(text('p'), 'big', 'After Wider'); uses(/function\s+useWidth|const\s+useWidth/, 'Write the hook useWidth.'); not(/withWidth/, 'withWidth is still there.')
start:
function withWidth(Inner) {
  return function WithWidth(props) {
    const [width, setWidth] = useState(300);
    return <Inner {...props} width={width} wider={() => setWidth(900)} />;
  };
}

const App = withWidth(({ width, wider }) => (
  <>
    <p>{width > 600 ? 'big' : 'small'}</p>
    <button onClick={wider}>Wider</button>
  </>
));
sol:
function useWidth() {
  const [width, setWidth] = useState(300);
  return { width, wider: () => setWidth(900) };
}

function App() {
  const { width, wider } = useWidth();
  return (
    <>
      <p>{width > 600 ? 'big' : 'small'}</p>
      <button onClick={wider}>Wider</button>
    </>
  );
}
```
```quiz A class has the state { a: 1, b: 2 } and calls this.setState({ a: 5 }). What is the state then?
* { a: 5, b: 2 } | In a class, setState merges.
- { a: 5 } | That is how the setter of useState works: it replaces.
- { a: 1, b: 2 } | Right after the call that is what this.state still shows, but not after the render.
```
?* What are the lifecycle methods, and what are they with hooks?
`componentDidMount` is an effect with `[]`, `componentDidUpdate` an effect with values in the list, `componentWillUnmount` the clean-up. But don't translate one to one. An effect stands for one topic.
?* What is a higher-order component?
A function that takes a component and returns a new one with extra props or behaviour, for example `connect`. Today a custom hook mostly does this better.
? What is the difference between a class and a function component?
Classes have `this`, lifecycle methods, and `setState` that merges. Functions have hooks and see the values of their own render. New code uses functions. Only error boundaries still need a class.
? Why do you need `bind` in classes?
A method that is handed over loses its `this`. `bind` in the constructor or an arrow function as a field keeps it.
? What is a render prop?
A prop that is a function returning elements. The component has the logic, and the caller decides what is drawn.
? What is new in React 19?
Actions with `useActionState` and `useOptimistic`, the function `use`, `ref` as a normal prop, stable Server Components, and `<title>` or `<meta>` in any component. Gone are `ReactDOM.render`, texts as refs, and `propTypes`.
? What is `PureComponent`?
A class that compares its props and state on the surface and skips the render if they are the same. For functions there is `memo`.
?+ Must you rewrite old classes?
No. They still work. Write new parts as functions, and change an old class when you have to work on it anyway.
?+ What did React 18 change?
`createRoot`, concurrent rendering, batching in promises and timers too, `useTransition`, `useDeferredValue`, `useId`, and streaming with Suspense on the server.

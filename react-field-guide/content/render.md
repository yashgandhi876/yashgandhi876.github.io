= A cook gets a new order slip. First the cook reads it and compares it with the plate that is already there (**render**). Only then does the hand move and change what is different (**commit**). Reading is cheap and can be stopped. The hand moves once, quickly, and in one go.
## Two phases
@demo phases
1. **Trigger.** A state changed, or the app starts.
2. **Render phase.** React calls your components and compares the new tree with the old one. Nothing on the page changes. React may stop, go on later, or throw the work away.
3. **Commit phase.** React changes the DOM, all at once. Then come `useLayoutEffect`, the paint, and `useEffect`.
“To render” does not mean “to change the page”. A component can render a hundred times without one change in the DOM.
## Why did my component render?
There are three reasons:
- its own **state** changed,
- its **parent** rendered,
- a **context** it reads changed.
“Its props changed” is not in the list. A child renders with its parent **even if its props are the same**.
```jsx Watch who renders
function Child() {
  console.log('  child');
  return <p>I have no props at all.</p>;
}

function App() {
  const [n, setN] = useState(0);
  console.log('app', n);
  return <><button onClick={() => setN(n + 1)}>Press: {n}</button><Child /></>;
}
```
That is usually fine, because most renders are quick. Chapter 11 shows what to do when they aren't.
## Reconciliation: comparing two trees
To compare two trees perfectly would take far too long. React uses two simple rules:
1. **Another type at the same place** means: throw the old part away, with all its state, and build a new one.
2. **The same type at the same place** means: keep it, and only change its attributes or props. In lists, the **key** says what belongs together.
@demo same
```jsx Same place, same component: the text stays
function Note({ to }) {
  return <p>To {to}: <input placeholder="type something" /></p>;
}

function App() {
  const [asha, setAsha] = useState(true);
  return (
    <>
      {asha ? <Note to="Asha" /> : <Note to="Bilal" />}
      <button onClick={() => setAsha(!asha)}>Change the person</button>
    </>
  );
}
```
Type something, then change the person. The text stays, because for React it is the same `Note` at the same place. Give the two different keys, `<Note key="a" …>` and `<Note key="b" …>`, and each person starts with an empty field.
! Never define a component inside another one. At each render it is a new function, so for React another type. The part is thrown away and built again each time, and an input loses its focus.
```jsx The field that loses its text
function App() {
  const [n, setN] = useState(0);
  function Field() { return <input placeholder="type here" />; }
  return <><Field /><button onClick={() => setN(n + 1)}>Draw again ({n})</button></>;
}
```
## Fiber
**Fiber** is the name of React's engine since version 16. For each component there is a small object, a fiber. It holds the state, the list of hooks, and links to the parent, the first child and the next brother or sister.
The old engine went through the tree in one go, by calling itself again and again, and could not stop. With fibers, React works in small steps. After each one it can look: is there something more urgent, such as a key press?
React keeps **two trees**: the one that is on the page, and the one it is working on. When the new one is ready, they change places. This is called **double buffering**. So people never see a page that is half done.
## Urgent and not urgent
A key press must show at once. A long list of results may wait a moment. This is **concurrent rendering**. You mark the update that may wait:
- `startTransition(() => setTab('all'))`: this change is not urgent. A new key press may interrupt it.
- `useDeferredValue(text)`: a copy of the value that may lag behind.
Chapter 11 has an example you can feel.
~ “React renders in two phases. In the render phase it calls components and compares trees, and it can be interrupted. In the commit phase it changes the DOM in one go. Keys and types decide what is kept and what is built again.”
```task x1 | The form must start empty when another person is chosen. Add one thing, and no effect.
hint: A different key makes a new component.
test: await type('input', 'secret'); await click('Bilal'); eq($('input').value, '', 'The field after choosing Bilal'); eq(text('b'), 'Bilal', 'The name'); not(/useEffect/, 'You need no effect.')
start:
function Form({ name }) {
  const [text, setText] = useState('');
  return <p><b>{name}</b> <input value={text} onChange={e => setText(e.target.value)} /></p>;
}

function App() {
  const [name, setName] = useState('Asha');
  return (
    <>
      {['Asha', 'Bilal'].map(n => <button key={n} onClick={() => setName(n)}>{n}</button>)}
      <Form name={name} />
    </>
  );
}
sol:
function Form({ name }) {
  const [text, setText] = useState('');
  return <p><b>{name}</b> <input value={text} onChange={e => setText(e.target.value)} /></p>;
}

function App() {
  const [name, setName] = useState('Asha');
  return (
    <>
      {['Asha', 'Bilal'].map(n => <button key={n} onClick={() => setName(n)}>{n}</button>)}
      <Form key={name} name={name} />
    </>
  );
}
```
```task x2 | The counter in the box jumps back to 0 when you press `Theme`. Find the reason and repair it.
hint: Where is Counter defined? Move it out of App.
test: await click('Count 0'); await click('Count 1'); await click('Theme'); eq(text('.box button'), 'Count 2', 'The counter after changing the theme'); await click('Theme'); eq(text('.box button'), 'Count 2', 'And after changing it back')
start:
function App() {
  const [dark, setDark] = useState(false);

  function Counter() {
    const [n, setN] = useState(0);
    return <button onClick={() => setN(n + 1)}>Count {n}</button>;
  }

  return (
    <>
      <div className={dark ? 'box on' : 'box'}><Counter /></div>
      <button onClick={() => setDark(!dark)}>Theme</button>
    </>
  );
}
sol:
function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Count {n}</button>;
}

function App() {
  const [dark, setDark] = useState(false);

  return (
    <>
      <div className={dark ? 'box on' : 'box'}><Counter /></div>
      <button onClick={() => setDark(!dark)}>Theme</button>
    </>
  );
}
```
```quiz A parent renders. Its child gets exactly the same props as before. What does the child do, without memo and without the compiler?
* It renders too | By default React goes down through the whole part below.
- It is skipped | Only with memo or the React Compiler.
- It changes the DOM again | It renders, but the result is the same, so the DOM is not touched.
```
?* What is reconciliation?
Comparing the new tree of elements with the old one to find the changes. Rules: another type means building that part again, the same type means updating it, and keys match the rows in a list.
?* What makes a component render again?
A change of its own state, a render of its parent, or a new value in a context it reads. New props are a result of the parent's render, not a reason of their own.
?* What is Fiber?
React's engine since version 16. The work is cut into small units, one per component, so React can pause, go on, drop work, and put urgent updates first.
? What is the difference between the render phase and the commit phase?
In the render phase React calls components and compares. It can be stopped and repeated, so it must be pure. In the commit phase it changes the DOM and runs the layout effects. That can't be interrupted.
? Why does the state disappear when the type changes?
State belongs to a place in the tree and to the type there. If a `<p>` becomes a `<div>`, or `Login` becomes `Home`, React removes the old part with everything in it.
? Why shouldn't you define a component inside another?
It is a new function at each render, so React sees another type each time. It removes the old one and builds a new one: state and focus are lost, and it is slow.
? Does a render always change the DOM?
No. If the new description is the same, React changes nothing on the page.
? What is concurrent rendering?
React can work on an update without blocking, and let a more urgent one go first. You use it with `startTransition`, `useDeferredValue` and `Suspense`.
?+ What does batching have to do with this?
React collects all changes of one event, and starts one render for all of them.
?+ How do you find out why something rendered?
With the Profiler in the React DevTools. It can record the reason for each render. Chapter 11 shows the way.

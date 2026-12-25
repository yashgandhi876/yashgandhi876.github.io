= A family with one purse. The parent holds it. A child that wants something can't reach in. It asks, the parent pays, and then everybody sees how much is left.
## Down with props, up with a function
```jsx The parent owns the number
function Stepper({ value, onMore }) {
  return <p>{value} cups <button onClick={onMore}>+</button></p>;
}

function App() {
  const [cups, setCups] = useState(1);
  return (
    <>
      <Stepper value={cups} onMore={() => setCups(cups + 1)} />
      <b>₹{cups * 120}</b>
    </>
  );
}
```
Data goes **down** as props. A wish goes **up** by calling a function that came as a prop. This is **one-way data flow**. If a number is wrong, there is only one place to look.
## Two components need the same thing
Move the state to their nearest common parent. This is called **lifting state up**.
@demo lift
```jsx Both fields always agree
function Field({ label, value, onChange }) {
  return <label>{label} <input type="number" value={value} onChange={e => onChange(+e.target.value)} /></label>;
}

function App() {
  const [rupees, setRupees] = useState(180);
  return (
    <>
      <Field label="Rupees" value={rupees} onChange={setRupees} />
      <Field label="Cups at ₹90" value={rupees / 90} onChange={cups => setRupees(cups * 90)} />
    </>
  );
}
```
The two fields don't know each other. There is **one source of truth**, and the second number is calculated.
## children: a box for anything
What stands between the tags arrives as the prop `children`. So a frame doesn't have to know what is inside.
```jsx A frame with two openings
function Card({ title, footer, children }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      {children}
      {footer && <small>{footer}</small>}
    </div>
  );
}

function App() {
  return (
    <Card title="Masala Tea" footer={<button>Buy</button>}>
      <p>Strong, with ginger.</p>
    </Card>
  );
}
```
React uses this **composition** where other languages use inheritance. You don't make “a card that is also a product”. You put a product into a card.
## Prop drilling, and what helps
Sometimes a value is needed far below, and five components in between only pass it on. That is **prop drilling**. Two cures:
1. **Compose differently.** Build the deep part high up and hand it down as `children`. Often that is enough.
2. **Context.** A value that everything below can read, without props.
```jsx Context: a radio station for one part of the tree
const Theme = createContext('light');

function Button() {
  const theme = useContext(Theme);
  return <button className={theme === 'dark' ? 'on' : ''}>I am {theme}</button>;
}

function Toolbar() {
  return <p>The toolbar knows nothing about it. <Button /></p>;
}

function App() {
  const [theme, setTheme] = useState('light');
  return (
    <Theme value={theme}>
      <Toolbar />
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>Switch</button>
    </Theme>
  );
}
```
Since React 19 the context itself is the tag. In older code you read `<Theme.Provider value={…}>`. Both work.
! When the value of a context changes, **every** component that reads it renders again, even if it uses only one small part. So don't put everything into one big context. Good for: theme, language, the logged-in user. Bad for: things that change at each key.
| How far does it have to go? | Use |
|---|---|
| one component | `useState` |
| brothers and sisters | lift it to the parent |
| far down, changes rarely | context |
| many places, changes often, many rules | a store, such as Redux (chapter 13) |
~ “I keep state as low as possible. I lift it when two components need it. I use context for things like theme or user, and a store when many parts change the same data.”
```task h1 | Only one panel may be open. Move the state up, so that opening one closes the other. The shop hours are open at the start.
hint: App keeps the title of the open panel. Each Panel gets open and onOpen.
test: eq(texts('p'), ['From 9 to 6'], 'At the start'); await click('Delivery'); eq(texts('p'), ['In two days'], 'After opening Delivery'); await click('Hours'); eq(texts('p'), ['From 9 to 6'], 'After opening Hours')
start:
function Panel({ title, children }) {
  const [open, setOpen] = useState(title === 'Hours');
  return (
    <div className="card">
      <button onClick={() => setOpen(true)}>{title}</button>
      {open && <p>{children}</p>}
    </div>
  );
}

function App() {
  return (
    <>
      <Panel title="Hours">From 9 to 6</Panel>
      <Panel title="Delivery">In two days</Panel>
    </>
  );
}
sol:
function Panel({ title, open, onOpen, children }) {
  return (
    <div className="card">
      <button onClick={onOpen}>{title}</button>
      {open && <p>{children}</p>}
    </div>
  );
}

function App() {
  const [open, setOpen] = useState('Hours');
  return (
    <>
      <Panel title="Hours" open={open === 'Hours'} onOpen={() => setOpen('Hours')}>From 9 to 6</Panel>
      <Panel title="Delivery" open={open === 'Delivery'} onOpen={() => setOpen('Delivery')}>In two days</Panel>
    </>
  );
}
```
```task h2 | `Greeting` must show the user's name without getting it as a prop from `Page`. Use a context.
hint: const User = createContext(null); then <User value="Asha"> around the page, and useContext(User) inside Greeting.
test: eq(text('p'), 'Hello, Asha', 'The greeting'); await click('Change user'); eq(text('p'), 'Hello, Bilal', 'After changing the user'); uses(/createContext/, 'Create a context.'); not(/<Page\s+\w/, 'Page should get no props.')
start:
function Greeting() {
  return <p>Hello, ???</p>;
}

function Page() {
  return <div className="card"><Greeting /></div>;
}

function App() {
  const [user, setUser] = useState('Asha');
  return (
    <>
      <Page />
      <button onClick={() => setUser('Bilal')}>Change user</button>
    </>
  );
}
sol:
const User = createContext(null);

function Greeting() {
  return <p>Hello, {useContext(User)}</p>;
}

function Page() {
  return <div className="card"><Greeting /></div>;
}

function App() {
  const [user, setUser] = useState('Asha');
  return (
    <User value={user}>
      <Page />
      <button onClick={() => setUser('Bilal')}>Change user</button>
    </User>
  );
}
```
```quiz A child shows a number that came as a prop. It should be possible to change it. What do you do?
* The parent also hands down a function, and the child calls it | The owner of the state changes it, and the new value flows down.
- The child changes the prop | Props are read-only. The parent wouldn't know.
- The child copies the prop into its own state | Then there are two truths, and they will differ one day.
```
?* What does “lifting state up” mean?
Two components need the same state, so you move it to their nearest common parent. It hands the value down as a prop, together with a function to change it.
?* What is prop drilling, and how do you avoid it?
Passing a prop through components that don't need it. First try composition: hand the finished part down as `children`. If many parts need the value, use context or a store.
?* How does context work, and when should you not use it?
`createContext` makes a channel, a provider puts a value on it, and `useContext` reads the nearest one above. All readers render again when the value changes. So it is not good for state that changes often or for one big object with everything.
?* Is context a replacement for Redux?
Not really. Context only carries a value to a place. It has no rules for changing it, no tools to look at the history, and all readers render again at each change. With Redux a component only renders again if the piece it selected has changed. For theme or user, context is enough.
? How does a child send data to its parent?
It calls a function that the parent passed as a prop, for example `onSelect(id)`.
? What is `children`?
A prop with everything that stands between the opening and the closing tag. It makes frames, dialogs and layouts possible that don't know their content.
? Composition or inheritance?
Composition. React has no use for component classes that extend each other. You put components into components, or pass them as props.
? Why do all readers of my context render although their value is the same?
Often the provider gets a new object at each render: `value={{ user, setUser }}`. Keep the object the same with `useMemo`, let the compiler do it, or split it into two contexts.
?+ What is a compound component?
A family like `<Tabs>`, `<Tab>` and `<Panel>`. The parent holds the state and shares it through context. The user of the family arranges the parts freely.

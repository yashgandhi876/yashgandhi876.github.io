= Think of a restaurant menu on a screen. Nobody repaints the whole wall when one price changes. You tell the screen what the menu is now, and it changes only that number. React is this screen: you say **what** the page should look like, and React works out **what to change**.
## A component is a function
A **component** is a function that returns a piece of a page. Its name starts with a capital letter. Press **Run**. It is real React.
```jsx Your first component
function App() {
  return (
    <div>
      <h2>Tea Shop</h2>
      <p>Open until {18 + 2}:00</p>
    </div>
  );
}
```
What looks like HTML inside JavaScript is **JSX**. Between `{ }` you can put any JavaScript value.
## Build big things from small ones
A component can use other components, like HTML tags. What you write as attributes arrives as one object. We call it **props**.
```jsx One component, used three times
function Product({ name, price }) {
  return <p className="card">{name}: ₹{price}</p>;
}

function App() {
  return (
    <>
      <Product name="Masala Tea" price={120} />
      <Product name="Filter Coffee" price={250} />
      <Product name="Clay Cup" price={90} />
    </>
  );
}
```
The empty tag `<> </>` is a **fragment**. It groups things without adding a `<div>` to the page. A component must return one thing, and a fragment is one thing.
> Props are read-only. A component never changes the props it got. It asks its parent to do that, as you will see in chapter 5.
## What JSX really is
The browser can't read JSX. A build tool turns each tag into a function call. That call returns a plain object, called a **React element**. It is a description, not a piece of the page.
@demo element
```jsx Look at the object
const el = <button className="on">Buy</button>;
console.log('type:', el.type);
console.log('props:', el.props);

function App() {
  return el;
}
```
React keeps the tree of these objects. Many people call it the **virtual DOM**. When something changes, React calls your component again, compares the new tree with the old one, and changes only what is different in the real page (the **DOM**).
@fig loop
~ “React lets me describe the page for each state. When the state changes, my component runs again, React compares the result with the last one and makes the smallest set of changes in the DOM.”
## State: the part that can change
Normal variables are forgotten when the function ends. `useState` gives a component a memory.
```jsx A counter
function App() {
  const [cups, setCups] = useState(1);

  return (
    <>
      <p>{cups} cups, ₹{cups * 120}</p>
      <button onClick={() => setCups(cups + 1)}>One more</button>
    </>
  );
}
```
You never write “find the paragraph and change its text”. You change the state, and the page follows. This style is called **declarative**. The older style, step by step, is called **imperative**.
## Rendering must be pure
“To render” means: React calls your component to ask what the page should look like. For the same props and state it must give the same answer, and it must not change anything outside.
```jsx A component that breaks the rule
let guests = 0;

function Cup() {
  guests = guests + 1;
  return <p>Cup for guest {guests}</p>;
}

function App() {
  const [n, setN] = useState(0);
  return <><Cup /><Cup /><button onClick={() => setN(n + 1)}>Draw again</button></>;
}
```
Press **Draw again**. The guests get new numbers, although nothing about them has changed. Give the number as a prop, and the problem is gone.
While you develop, `<StrictMode>` calls your components twice to make such mistakes visible. In the finished app it does nothing.
## React and the things around it
React only does the page. You choose the rest: a router, a way to load data, sometimes a store like Redux. A **framework** such as Next.js brings these parts together and also renders on the server. For an app that only runs in the browser, people start with a build tool such as Vite. The old starter, Create React App, was retired in 2025.
| | React | Angular |
|---|---|---|
| What it is | a library for the page | a framework with router, forms and HTTP |
| Page parts | JSX in functions | templates in classes |
| Change | the component runs again | signals say what changed |
| You choose | most tools yourself | little, it is included |
```task b1 | Write a component `Hello` that shows `Hello, Asha!` in a paragraph. The name comes in as a prop. Use it twice: for Asha and for Bilal.
hint: function Hello({ name }) { return <p>…</p>; }
test: eq(texts('p'), ['Hello, Asha!', 'Hello, Bilal!'], 'The paragraphs'); uses(/<Hello[\s\S]*<Hello/, 'Use <Hello … /> twice.')
start:
function App() {
  return <p>Hello, Asha!</p>;
}
sol:
function Hello({ name }) {
  return <p>Hello, {name}!</p>;
}

function App() {
  return (
    <>
      <Hello name="Asha" />
      <Hello name="Bilal" />
    </>
  );
}
```
```task b2 | The button must add one like. Give the component a memory, and show `Likes: 0` at the start.
hint: A normal variable is not enough. Use useState.
test: eq(text('p'), 'Likes: 0', 'At the start'); await click('Like', 3); eq(text('p'), 'Likes: 3', 'After three presses')
start:
function App() {
  let likes = 0;
  return (
    <>
      <p>Likes: {likes}</p>
      <button onClick={() => { likes = likes + 1; }}>Like</button>
    </>
  );
}
sol:
function App() {
  const [likes, setLikes] = useState(0);
  return (
    <>
      <p>Likes: {likes}</p>
      <button onClick={() => setLikes(likes + 1)}>Like</button>
    </>
  );
}
```
```quiz What does a component give back to React?
* A description of the page, made of plain objects | React compares it with the last one and then changes the DOM.
- A piece of the real page | React creates and changes the real elements itself.
- A text with HTML | JSX looks like HTML, but it becomes function calls that return objects.
```
?* What is React?
A JavaScript library for building pages out of components. You describe how the page looks for each state, and React keeps the real page in step. It does not bring a router or a way to load data. A framework like Next.js adds those.
?* What is the virtual DOM, and why does it help?
The tree of plain objects that your components return. React compares the new tree with the old one and touches the real DOM only where they differ. The gain is that you can write “the page looks like this” without redrawing everything. It is not faster than perfect hand-written DOM code. It is fast enough and much simpler.
?* What is the difference between props and state?
Props come from the parent and are read-only for the component. State belongs to the component itself, and it can change it with its setter. A change in either one makes the component render again.
?* What is JSX? Can the browser run it?
A way to write tags inside JavaScript. The browser can't run it. A build tool changes each tag into a function call (`jsx(…)` today, `React.createElement(…)` earlier).
? What is the difference between an element and a component?
A component is the function. An element is the object you get from writing `<Product />`. It says “use this component, with these props”.
? What is a fragment, and when does it need a longer form?
A group without an extra tag on the page. In a list it needs a key, and then you write `<Fragment key={id}>`, because `<>` can't have attributes.
? Why must a component's name start with a capital letter?
JSX uses it to decide. `<product>` is taken as an HTML tag, `<Product>` as your component.
? What does “pure” mean for a component?
Same props and state, same result, and no changes to anything outside while it renders. React may call a component more than once or drop a result, so a side effect while rendering would happen at strange times.
?+ Why do my components run twice while I develop?
`StrictMode` does that on purpose, to show code that is not pure and effects without a proper clean-up. It does not happen in the production build.
?+ Is React a framework?
Strictly no: it only covers the page. In talk, people often call it one. Say what you mean: “a library, which we use inside Next.js”.

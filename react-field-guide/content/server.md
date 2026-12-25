= Two ways to serve soup. Send people the recipe and let them cook at home (**in the browser**). Or bring a ready plate, and add the spoon a moment later (**on the server**). The plate is quicker on the table. But until the spoon comes, you can only look at it.
## CSR, SSR, SSG
| Name | Who makes the HTML | When | Good for |
|---|---|---|---|
| **CSR**, client-side rendering | the browser | after the JavaScript has loaded | dashboards behind a login |
| **SSR**, server-side rendering | the server | at each request | shops, news, pages for one person |
| **SSG**, static generation | the build | once, before anyone asks | blogs, documentation |
| **ISR**, a mix (Next.js) | the build, then again after a time | now and then | big catalogues |
@demo hydrate
The server runs your components and sends text:
```jsx renderToString is what a server does
function Product({ name }) {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(true)}>{name} {liked ? '♥' : '♡'}</button>;
}

console.log(renderToString(<Product name="Tea" />));

function App() {
  return <p>Look below: the HTML has no onClick in it.</p>;
}
```
Real servers send it in pieces (**streaming**): first the frame, then each part under a `<Suspense>` when it is ready.
## Hydration
The HTML is there, but it is a photo. **Hydration** means: React runs your components once more in the browser, finds the elements that already exist, and connects the event handlers to them.
For that, both sides must come to the **same result**. If not, you get a hydration error, and React throws that part away and builds it again.
```jsx Two sides that don't agree
function Page() {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.innerHTML = '<p>Good morning</p>';            // this came from the server
    hydrateRoot(ref.current, <p>Good evening</p>, {          // the browser thinks otherwise
      onRecoverableError: e => console.log(e.message.split('.')[0]),
    });
  }, []);
  return <div ref={ref} />;
}
```
Usual reasons: the time or `Math.random()`, `window` and `localStorage` while rendering, another time zone or language, and wrong HTML such as a `<div>` in a `<p>`.
Cures: read such values in an effect, use `useId` for ids, or `suppressHydrationWarning` for a single text such as a clock.
## Server Components
A **Server Component** runs only on the server (or while building). Its code is never sent to the browser. So it may read a database directly, and it may be `async`.
```show A Server Component with a small client part
// app/products/page.jsx – runs on the server
import { LikeButton } from './LikeButton';

export default async function Page() {
  const products = await db.products.findAll();
  return products.map(p => <p key={p.id}>{p.name} <LikeButton id={p.id} /></p>);
}

// LikeButton.jsx – is sent to the browser
'use client';
export function LikeButton({ id }) {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(!liked)}>{liked ? '♥' : '♡'}</button>;
}
```
| | Server Component | Client Component |
|---|---|---|
| Marked with | nothing, it is the default in the App Router of Next.js | `'use client'` at the top of the file |
| Code goes to the browser | no | yes |
| `useState`, `useEffect`, `onClick` | no | yes |
| Database, secret keys, `async` | yes | no |
| Runs again in the browser | never | at each change |
! A Client Component is **also** rendered on the server, for the first HTML. `'use client'` doesn't mean “only in the browser”. It means: here begins the part that is sent along and hydrated.
What a Server Component hands to a client one must travel over the network: texts, numbers, objects, dates, elements, promises. Not a normal function.
**Server Functions** go the other way. A function marked with `'use server'` runs on the server, and a form or button in the browser may call it.
! Each Server Function is an open door to your server, like any API. Check who calls it and what comes in. In December 2025 a serious security hole was found in this part of React (CVE-2025-55182). Keep React and your framework up to date.
~ “SSR is about **when** the HTML is made. Server Components are about **where** the code lives: their JavaScript never reaches the browser. The two work together.”
```task v1 | The server doesn't know the width of the window, so this page would not hydrate cleanly. Render `Hello` first, and add the width after the page is ready: `Hello, 800 pixels`.
after: To follow the width while it changes, useSyncExternalStore is the better tool. It has a place for the value on the server.
hint: const [width, setWidth] = useState(null), and an effect that sets it once.
test: uses(/useEffect/, 'Read the width in an effect.'); ok(/^Hello, \d+ pixels$/.test(text('p')), `In the end the page should say “Hello, … pixels”, but it says “${text('p')}”.`)
test: not(/useState\(\s*(\(\)\s*=>\s*)?window/, 'The first value must be the same on server and browser.'); not(/const\s+width\s*=\s*window/, 'Don’t read the window while rendering.')
start:
function App() {
  const width = window.innerWidth;
  return <p>Hello, {width} pixels</p>;
}
sol:
function App() {
  const [width, setWidth] = useState(null);

  useEffect(() => { setWidth(window.innerWidth); }, []);

  return <p>Hello{width !== null && `, ${width} pixels`}</p>;
}
```
```quiz A component needs useState. The page is a Server Component. What do you do?
* Put only this small part into a file with 'use client' | The rest stays on the server, and little code is sent.
- Put 'use client' at the top of the page | It works, but then all of the page goes to the browser.
- Use useState on the server | There is no state there. The component runs once and is done.
```
?* What is the difference between CSR and SSR?
With CSR the browser gets an almost empty page and builds everything with JavaScript. With SSR the server sends finished HTML, so people and search engines see something sooner. The page can only be clicked after hydration.
?* What is hydration, and what is a hydration error?
React connects itself to the HTML from the server: it renders once in the browser and attaches the handlers. If the browser's result differs, for example because of the time or `window`, you get an error and React builds that part again.
?* What are React Server Components?
Components that run only on the server. Their code isn't sent to the browser, they can read data directly, and they can't have state or handlers. The parts that react to clicks are Client Components.
?* What is the difference between SSR and Server Components?
SSR makes HTML out of components that also run in the browser later. Server Components never run in the browser. You can have one without the other, but usually they are used together.
? What does `'use client'` mean?
From this file on, the components and what they import are sent to the browser and hydrated. They are still rendered on the server for the first HTML.
? Why use Next.js?
React covers only the page. Next.js adds routes from files, rendering on the server or at build time, Server Components, image sizes and caching. For an app behind a login, a simple Vite project may be enough.
? What is streaming SSR?
The server sends the frame at once and the slower parts later, each under its `<Suspense>`. One slow query no longer holds up the whole page.
? Do effects run on the server?
No. Only the component function runs there. That is why values from the browser belong in an effect.
?+ When is SSR not worth it?
For tools behind a login that no search engine sees. It costs a server and brings problems such as hydration errors.
?+ How do you pass data from a Server to a Client Component?
As props, as long as they can be sent over the network. You can also pass finished Server Components as `children` into a Client Component.

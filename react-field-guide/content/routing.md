= A shop with many rooms and one door sign. When you go from room to room, the sign changes, but nobody rebuilds the house. In a **single-page app** the address changes, and JavaScript swaps the content without loading a new page.
React has no router of its own. This chapter uses **React Router**. Next.js and TanStack Router do the same job in other ways.
## Addresses and pages
```jsx A small shop with three addresses
function Product() {
  const { id } = useParams();
  return <p>You look at product {id}.</p>;
}

function App() {
  return (
    <BrowserRouter>
      <nav>
        <NavLink to="/">Home</NavLink> <NavLink to="/product/7">Product 7</NavLink> <NavLink to="/hello">Broken link</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<p>Welcome!</p>} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="*" element={<p>Nothing here.</p>} />
      </Routes>
    </BrowserRouter>
  );
}
```
(Inside this practice box the address bar doesn't change. The router only pretends.)
- `<Link>` changes the address without a reload. A plain `<a href>` would load the whole app again, and all state would be gone.
- `<NavLink>` also gets the class `active` when it fits.
- `:id` is a gap. `useParams` reads what was in it, always as a **text**.
## Which route wins?
React Router gives each route points and takes the **best** match. The order doesn't matter. A fixed word beats a gap, and `*` comes last.
@demo routes
(Angular and Express take the first match. There the order does matter. Interviewers like this difference.)
## Pages with a shared frame
Routes can be nested. The parent draws the frame, and `<Outlet />` is the hole for the child.
```jsx A layout with an Outlet
function Account() {
  return (
    <div className="card">
      <nav><NavLink to="/account" end>Profile</NavLink> <NavLink to="/account/orders">Orders</NavLink></nav>
      <Outlet />
    </div>
  );
}

function App() {
  return (
    <MemoryRouter initialEntries={['/account']}>
      <Routes>
        <Route path="/account" element={<Account />}>
          <Route index element={<p>Asha, Pune</p>} />
          <Route path="orders" element={<p>Two orders</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}
```
The `index` route is shown when the address stops at the parent.
## State in the address
A filter, a page number, an open tab: if someone should be able to share it as a link, it belongs in the address. `useSearchParams` works like `useState`, but the value lives behind the `?`.
```jsx The filter survives a reload and can be sent to a friend
function Shop() {
  const [params, setParams] = useSearchParams();
  const kind = params.get('kind') ?? 'all';
  return (
    <>
      {['all', 'tea', 'coffee'].map(k => (
        <button key={k} className={k === kind ? 'on' : ''} onClick={() => setParams({ kind: k })}>{k}</button>
      ))}
      <p>{useLocation().pathname}{useLocation().search}</p>
    </>
  );
}

function App() {
  return <MemoryRouter initialEntries={['/shop']}><Shop /></MemoryRouter>;
}
```
## Private pages
A guard is only a component. It shows the page, or sends people to the login.
```jsx Log in first
const Auth = createContext(null);

function Private() {
  const { user } = useContext(Auth);
  const here = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" state={{ from: here.pathname }} replace />;
}

function Login() {
  const { setUser } = useContext(Auth), go = useNavigate(), from = useLocation().state?.from ?? '/';
  return <button onClick={() => { setUser('Asha'); go(from, { replace: true }); }}>Log in, then go to {from}</button>;
}

function App() {
  const [user, setUser] = useState(null);
  return (
    <Auth value={{ user, setUser }}>
      <MemoryRouter>
        <nav><Link to="/orders">My orders</Link></nav>
        <Routes>
          <Route path="/" element={<p>Home</p>} />
          <Route path="/login" element={<Login />} />
          <Route element={<Private />}><Route path="/orders" element={<p>Orders of {user}</p>} /></Route>
        </Routes>
      </MemoryRouter>
    </Auth>
  );
}
```
`replace` overwrites the last entry in the history, so the back button doesn't lead to the login again.
! A private route only hides the page. All code of the app is in the browser, and anybody can read it. The **server** must check each request.
## Load code only when it is needed
```jsx lazy and Suspense
const Report = lazy(() => new Promise(ok => {
  console.log('the file is loading now');
  setTimeout(() => ok({ default: () => <p>The big report</p> }), 500);
}));

function App() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Show the report</button>
      {open && <Suspense fallback={<p>One moment…</p>}><Report /></Suspense>}
    </>
  );
}
```
In a real app you write `lazy(() => import('./Report'))`. The build tool puts that file into its own package. This is **code splitting**, and routes are the best place for it.
## Three ways to use React Router
| Mode | You write | You get |
|---|---|---|
| Declarative | `<BrowserRouter>` and `<Routes>` | pages, links, parameters |
| Data | `createBrowserRouter([…])` | also `loader` (data before the page) and `action` (forms) |
| Framework | route files, a build plugin | also server rendering and splitting; this is what Remix became |
Since version 8 (June 2026) there is only the package `react-router`. Older projects import from `react-router-dom`.
```task r1 | Finish the shop. `/product/3` must show `Product 3`, and an unknown address must show `Not found`.
hint: Two more routes: path="/product/:id" and path="*". Read the id with useParams.
test: eq(text('p'), 'Home', 'At the start'); await click('Tea'); eq(text('p'), 'Product 3', 'After the link Tea'); await click('Cup'); eq(text('p'), 'Product 4', 'After the link Cup'); await click('Lost'); eq(text('p'), 'Not found', 'After the broken link')
test: uses(/useParams/, 'Read the id with useParams.')
start:
function App() {
  return (
    <BrowserRouter>
      <nav><Link to="/product/3">Tea</Link> <Link to="/product/4">Cup</Link> <Link to="/abc">Lost</Link></nav>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
      </Routes>
    </BrowserRouter>
  );
}
sol:
function Product() {
  const { id } = useParams();
  return <p>Product {id}</p>;
}

function App() {
  return (
    <BrowserRouter>
      <nav><Link to="/product/3">Tea</Link> <Link to="/product/4">Cup</Link> <Link to="/abc">Lost</Link></nav>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="*" element={<p>Not found</p>} />
      </Routes>
    </BrowserRouter>
  );
}
```
```task r2 | Keep the page number in the address, as `?page=2`, instead of in the state. Without it, the page is 1.
hint: const [params, setParams] = useSearchParams(); const page = Number(params.get('page') ?? 1);
test: eq(texts('p'), ['Page 1', ''], 'At the start'); await click('Next'); eq(texts('p'), ['Page 2', '?page=2'], 'After Next'); await click('Next'); eq(texts('p'), ['Page 3', '?page=3'], 'After Next twice')
start:
function List() {
  const [page, setPage] = useState(1);
  return (
    <>
      <p>Page {page}</p>
      <button onClick={() => setPage(page + 1)}>Next</button>
      <p>{useLocation().search}</p>
    </>
  );
}

function App() {
  return <BrowserRouter><List /></BrowserRouter>;
}
sol:
function List() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  return (
    <>
      <p>Page {page}</p>
      <button onClick={() => setParams({ page: page + 1 })}>Next</button>
      <p>{useLocation().search}</p>
    </>
  );
}

function App() {
  return <BrowserRouter><List /></BrowserRouter>;
}
```
```quiz Where should the chosen filter of a product list live?
* In the address | A reload, the back button and a shared link keep it.
- In useState | It works, but a reload or a shared link loses it.
- In a ref | A ref doesn't draw the list again.
```
?* How does routing work in a single-page app?
The router changes the address with the browser's History API, without a request. It finds the route that fits and renders its component. The server must send the same `index.html` for all addresses, otherwise a reload gives a 404.
?* How do you protect a route?
With a component that checks the user and renders `<Outlet />` or `<Navigate to="/login" replace />`. It is only for comfort. The server has to check the rights at each request.
?* What is the difference between `<Link>` and `<a>`?
`<Link>` changes the address without loading the page again, so the state stays. `<a>` starts the app from zero.
? What is `<Outlet />`?
The place in a parent route where the child route is drawn. With it, several pages share a frame.
? How do you read values from the address?
`useParams` for parts of the path such as `:id`, `useSearchParams` for what stands after the `?`. Both give texts.
? When do you use `useNavigate` instead of `<Link>`?
When your code decides, for example after a form was saved. If people click to go somewhere, use a link. Then they can also open it in a new tab.
? What is code splitting?
Cutting the JavaScript into several files and loading each one when it is needed. In React with `lazy(() => import(…))` and `Suspense`, mostly one file per route.
?+ What do loaders give you?
The router starts loading the data as soon as you click, before the component renders. The data of all nested routes loads at the same time, so there is no waterfall.
?+ A reload of `/orders` gives a 404 on the server. Why?
The server looks for a file with that name. Tell it to send `index.html` for all unknown addresses. Then the router in the browser takes over.

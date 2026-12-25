= In the coding round (many call it **machine coding**) you get 30 to 90 minutes and a small app to build. Nobody expects perfect code. They watch how you cut the problem into parts, name things, and check your own work.
## A plan for the clock
1. **Ask (2 minutes).** What happens with an empty list? Does it need a server? Must it look nice?
2. **Say the state aloud (2 minutes).** “I need the items and the typed text. The number of open ones follows from that.”
3. **Build the smallest thing that works.** Then add.
4. **Keep talking.** Say why, not what you type.
5. **Use the last five minutes to test:** empty, twice, very fast, with the keyboard.
> Points that interviewers note: no state that could be calculated, good keys, clean-up in effects, real `<button>` and `<label>`, and errors that are shown.
The nine tasks below come from the lists of apps that interviews often ask for. The start code is only a frame. Try each one for 20 minutes before you look at the solution.
```task m1 | **To-do list.** Type a job and add it with the button or the Enter key. An empty text adds nothing. `Delete …` removes a job. The paragraph says how many are left.
hint: A form gives you the Enter key for free. State: the text and the list.
test: await submit(); eq(texts('li span'), [], 'After an empty text'); await type('input', 'Buy tea'); await submit(); await type('input', 'Call Asha'); await submit(); eq(texts('li span'), ['Buy tea', 'Call Asha'], 'After adding two jobs'); eq($('input').value, '', 'The field after adding'); eq(text('p'), '2 left', 'The number')
test: await click('Delete Buy tea'); eq(texts('li span'), ['Call Asha'], 'After deleting'); eq(text('p'), '1 left', 'The number after deleting'); await type('input', 'Call Asha'); await submit(); eq(texts('li span'), ['Call Asha', 'Call Asha'], 'The same text twice'); await click('Delete Call Asha'); eq(texts('li span'), ['Call Asha'], 'Only one of the two is deleted'); quiet()
start:
function App() {
  return (
    <form>
      <input aria-label="New job" />
      <button>Add</button>
      <ul></ul>
      <p>0 left</p>
    </form>
  );
}
sol:
function App() {
  const [text, setText] = useState('');
  const [jobs, setJobs] = useState([]);
  const nextId = useRef(1);

  function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setJobs([...jobs, { id: nextId.current++, text: text.trim() }]);
    setText('');
  }

  return (
    <form onSubmit={add}>
      <input aria-label="New job" value={text} onChange={e => setText(e.target.value)} />
      <button>Add</button>
      <ul>
        {jobs.map(j => (
          <li key={j.id}>
            <span>{j.text}</span>{' '}
            <button type="button" aria-label={'Delete ' + j.text} onClick={() => setJobs(jobs.filter(x => x.id !== j.id))}>×</button>
          </li>
        ))}
      </ul>
      <p>{jobs.length} left</p>
    </form>
  );
}
```
```task m2 | **Search with a server.** Ask `/api/products?q=…` 200 ms after the last key. Show the names, `Loading…` meanwhile, and `Nothing found`. No request for an empty field. An old answer must never win.
hint: One effect on the text: a timer and an AbortController, and both are stopped in the clean-up.
test: await sleep(300); eq(String(asked.length), '0', 'Requests for an empty field'); await type('input', 'c'); await sleep(30); await type('input', 'co'); await sleep(30); await type('input', 'cof'); eq(text('p'), 'Loading…', 'While waiting'); await sleep(500); eq(texts('li'), ['Filter Coffee'], 'For “cof”'); eq(String(asked.length), '1', 'Requests after typing quickly')
test: await type('input', 'zzz'); await sleep(500); eq(text('p'), 'Nothing found', 'For “zzz”'); await type('input', 't'); await sleep(260); await type('input', 'tea'); await sleep(700); eq(texts('li'), ['Masala Tea', 'Green Tea'], 'After “t” and then “tea”')
start:
function App() {
  const [q, setQ] = useState('');
  return (
    <>
      <input aria-label="Search" value={q} onChange={e => setQ(e.target.value)} />
      <ul></ul>
    </>
  );
}
sol:
function App() {
  const [q, setQ] = useState('');
  const [state, setState] = useState({ status: 'idle', items: [] });

  function change(e) {
    const text = e.target.value;
    setQ(text);
    setState({ status: text.trim() ? 'loading' : 'idle', items: [] });
  }

  useEffect(() => {
    if (!q.trim()) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch('/api/products?q=' + encodeURIComponent(q), { signal: stop.signal });
        if (!r.ok) throw new Error('Status ' + r.status);
        setState({ status: 'ok', items: await r.json() });
      } catch (e) {
        if (e.name !== 'AbortError') setState({ status: 'error', items: [] });
      }
    }, 200);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [q]);

  return (
    <>
      <input aria-label="Search" value={q} onChange={change} />
      {state.status === 'loading' && <p>Loading…</p>}
      {state.status === 'error' && <p>That did not work</p>}
      {state.status === 'ok' && state.items.length === 0 && <p>Nothing found</p>}
      <ul>{state.items.map(p => <li key={p.id}>{p.name}</li>)}</ul>
    </>
  );
}
```
```task m3 | **Star rating.** Five buttons with the names `1 star` to `5 stars`. The chosen number stays filled (★), the rest is empty (☆). Moving the mouse over a star shows a preview. Clicking the chosen star again takes the rating back to 0.
hint: Two states: rating and hover. Filled if i <= (hover || rating).
test: eq(text('.stars'), '☆☆☆☆☆', 'At the start'); await click('3 stars'); await hover('[aria-label="3 stars"]', false); eq(text('.stars'), '★★★☆☆', 'After choosing 3'); await hover('[aria-label="5 stars"]'); eq(text('.stars'), '★★★★★', 'With the mouse over star 5'); await hover('[aria-label="5 stars"]', false); eq(text('.stars'), '★★★☆☆', 'After the mouse has left'); await click('3 stars'); await hover('[aria-label="3 stars"]', false); eq(text('.stars'), '☆☆☆☆☆', 'After pressing 3 again')
start:
function App() {
  return <div className="stars"></div>;
}
sol:
function App() {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const shown = hover || rating;

  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          aria-label={i === 1 ? '1 star' : `${i} stars`}
          onClick={() => setRating(i === rating ? 0 : i)}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
        >
          {i <= shown ? '★' : '☆'}
        </button>
      ))}
    </div>
  );
}
```
```task m4 | **Accordion.** Only one answer is open at a time. A click on the open question closes it. Each button says `aria-expanded`.
hint: The state is the id of the open one, or null.
test: eq(texts('p'), [], 'At the start'); await click('What is JSX?'); eq(texts('p'), ['Tags in JavaScript'], 'After the first question'); eq(btn('What is JSX?').getAttribute('aria-expanded'), 'true', 'aria-expanded of the open one'); await click('What is a hook?'); eq(texts('p'), ['A function that starts with use'], 'After the second question'); eq(btn('What is JSX?').getAttribute('aria-expanded'), 'false', 'aria-expanded of the closed one'); await click('What is a hook?'); eq(texts('p'), [], 'After pressing it again')
start:
const items = [
  { id: 1, q: 'What is JSX?', a: 'Tags in JavaScript' },
  { id: 2, q: 'What is a hook?', a: 'A function that starts with use' },
];

function App() {
  return <div>{items.map(i => <div key={i.id}><button>{i.q}</button></div>)}</div>;
}
sol:
const items = [
  { id: 1, q: 'What is JSX?', a: 'Tags in JavaScript' },
  { id: 2, q: 'What is a hook?', a: 'A function that starts with use' },
];

function App() {
  const [open, setOpen] = useState(null);

  return (
    <div>
      {items.map(i => (
        <div key={i.id}>
          <button aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>{i.q}</button>
          {open === i.id && <p>{i.a}</p>}
        </div>
      ))}
    </div>
  );
}
```
```task m5 | **Pages.** Show 3 of the 8 names at a time, with `Back` and `Next`, and `Page 1 of 3`. The buttons are disabled at the ends.
hint: The only state is the page. The rest follows: slice((page - 1) * 3, page * 3).
test: eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'Page 1'); eq(text('p'), 'Page 1 of 3', 'The text'); ok(btn('Back').disabled, 'Back must be disabled on page 1.'); await click('Next'); eq(texts('li'), ['Dev', 'Esha', 'Farid'], 'Page 2'); await click('Next'); eq(texts('li'), ['Gita', 'Hari'], 'Page 3'); ok(btn('Next').disabled, 'Next must be disabled on page 3.'); ok(!btn('Back').disabled, 'Back must work on page 3.')
start:
const names = ['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farid', 'Gita', 'Hari'];

function App() {
  return (
    <>
      <ul></ul>
      <button>Back</button>
      <button>Next</button>
      <p></p>
    </>
  );
}
sol:
const names = ['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farid', 'Gita', 'Hari'];
const SIZE = 3;

function App() {
  const [page, setPage] = useState(1);
  const pages = Math.ceil(names.length / SIZE);
  const shown = names.slice((page - 1) * SIZE, page * SIZE);

  return (
    <>
      <ul>{shown.map(n => <li key={n}>{n}</li>)}</ul>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Back</button>
      <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
      <p>Page {page} of {pages}</p>
    </>
  );
}
```
```task m6 | **Stopwatch** with `Start`, `Stop` and `Reset`. It shows seconds with one digit after the point, such as `0.5`. Pressing Start twice must not make it run faster.
hint: State: ms and running. An effect on running starts the interval and stops it in the clean-up. Exact: remember when it started, and calculate from Date.now().
test: eq(text('p'), '0.0', 'At the start'); await click('Start'); await click('Start'); await sleep(500); await click('Stop'); const a = +text('p'); ok(a >= 0.4 && a <= 0.9, `After about half a second it shows ${a}.`); await sleep(250); eq(text('p'), a.toFixed(1), 'It must stand still after Stop')
test: await click('Start'); await sleep(300); await click('Stop'); const b = +text('p'); ok(b >= 0.6 && b <= 1.4, `After starting again it should go on, but it shows ${b}.`); await click('Reset'); eq(text('p'), '0.0', 'After Reset'); uses(/clearInterval|cancelAnimationFrame/, 'Stop the interval in the clean-up.')
start:
function App() {
  return (
    <>
      <p>0.0</p>
      <button>Start</button>
      <button>Stop</button>
      <button>Reset</button>
    </>
  );
}
sol:
function App() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const passed = now - last;
      last = now;
      setMs(m => m + passed);
    }, 50);
    return () => clearInterval(id);
  }, [running]);

  return (
    <>
      <p>{(ms / 1000).toFixed(1)}</p>
      <button onClick={() => setRunning(true)}>Start</button>
      <button onClick={() => setRunning(false)}>Stop</button>
      <button onClick={() => { setRunning(false); setMs(0); }}>Reset</button>
    </>
  );
}
```
```task m7 | **Folder tree.** Show the tree. A click on a folder opens or closes it. Files are plain text in a `<span>`. At the start all folders are closed.
hint: A component that uses itself for the children. Each folder has its own state “open”.
test: eq(texts('button'), ['src'], 'At the start'); await click('src'); eq(texts('button'), ['src', 'pages'], 'Folders after opening src'); eq(texts('span'), ['App.jsx'], 'Files after opening src'); await click('pages'); eq(texts('span'), ['Home.jsx', 'Cart.jsx', 'App.jsx'], 'Files after opening pages'); await click('src'); eq(texts('span'), [], 'After closing src')
start:
const tree = { name: 'src', children: [
  { name: 'pages', children: [{ name: 'Home.jsx' }, { name: 'Cart.jsx' }] },
  { name: 'App.jsx' },
] };

function App() {
  return <div></div>;
}
sol:
const tree = { name: 'src', children: [
  { name: 'pages', children: [{ name: 'Home.jsx' }, { name: 'Cart.jsx' }] },
  { name: 'App.jsx' },
] };

function Node({ node }) {
  const [open, setOpen] = useState(false);
  if (!node.children) return <span>{node.name}</span>;

  return (
    <div>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>{node.name}</button>
      {open && <ul>{node.children.map(c => <li key={c.name}><Node node={c} /></li>)}</ul>}
    </div>
  );
}

function App() {
  return <Node node={tree} />;
}
```
```task m8 | **Tic-tac-toe.** Nine buttons with the labels `cell 1` to `cell 9`. X begins. The paragraph says `Next: X`, `Winner: X` or `Draw`. A taken cell can't be changed, and after a win nothing can. `New game` starts again.
hint: One state: the array with nine places. Who is next, and who has won, you calculate.
test: eq(text('p'), 'Next: X', 'At the start'); await click('cell 1'); eq(text('p'), 'Next: O', 'After X'); await click('cell 1'); eq(btn('cell 1').textContent, 'X', 'A taken cell'); eq(text('p'), 'Next: O', 'After pressing a taken cell'); for (const c of [4, 2, 5, 3]) await click('cell ' + c); eq(text('p'), 'Winner: X', 'X has the top row'); await click('cell 9'); eq(btn('cell 9').textContent, '', 'A cell after the win')
test: await click('New game'); eq(text('p'), 'Next: X', 'A new game'); for (const c of [1, 2, 3, 5, 4, 6, 8, 7, 9]) await click('cell ' + c); eq(text('p'), 'Draw', 'A full board without a winner')
start:
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function App() {
  return (
    <>
      <p>Next: X</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gridAutoRows: 44, gap: 4 }}></div>
      <button>New game</button>
    </>
  );
}
sol:
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const EMPTY = Array(9).fill('');

function App() {
  const [cells, setCells] = useState(EMPTY);
  const used = cells.filter(Boolean).length;
  const next = used % 2 === 0 ? 'X' : 'O';
  const line = LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]);
  const winner = line && cells[line[0]];

  function play(i) {
    if (cells[i] || winner) return;
    setCells(cells.map((c, k) => k === i ? next : c));
  }

  return (
    <>
      <p>{winner ? `Winner: ${winner}` : used === 9 ? 'Draw' : `Next: ${next}`}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gridAutoRows: 44, gap: 4 }}>
        {cells.map((c, i) => <button key={i} aria-label={'cell ' + (i + 1)} onClick={() => play(i)}>{c}</button>)}
      </div>
      <button onClick={() => setCells(EMPTY)}>New game</button>
    </>
  );
}
```
```task m9 | **Cart with Redux Toolkit.** `Add` puts a product into the cart, or raises its number. `−` lowers it, and at 0 the line disappears. Show each line as `Tea × 2` in a `<span>`, and the total in a `<b>` as `₹330`.
hint: State: a list of { id, qty }. The price stays in the list of products, and the total is a selector.
test: eq(text('b'), '₹0', 'At the start'); await click('Add Tea', 2); await click('Add Cup'); eq(texts('span'), ['Tea × 2', 'Cup × 1'], 'After adding'); eq(text('b'), '₹330', 'The total'); await click('Less Tea'); eq(texts('span'), ['Tea × 1', 'Cup × 1'], 'After one less'); await click('Less Tea'); eq(texts('span'), ['Cup × 1'], 'At zero the line is gone'); eq(text('b'), '₹90', 'The total at the end')
test: uses(/createSlice/, 'Use createSlice.'); quiet()
start:
const products = [{ id: 1, name: 'Tea', price: 120 }, { id: 2, name: 'Cup', price: 90 }];

function App() {
  return (
    <>
      {products.map(p => <button key={p.id}>Add {p.name}</button>)}
      <ul></ul>
      <b>₹0</b>
    </>
  );
}
sol:
const products = [{ id: 1, name: 'Tea', price: 120 }, { id: 2, name: 'Cup', price: 90 }];
const byId = id => products.find(p => p.id === id);

const cart = createSlice({
  name: 'cart',
  initialState: [],
  reducers: {
    added(lines, { payload: id }) {
      const line = lines.find(l => l.id === id);
      if (line) line.qty++;
      else lines.push({ id, qty: 1 });
    },
    lowered(lines, { payload: id }) {
      const i = lines.findIndex(l => l.id === id);
      if (i >= 0 && --lines[i].qty === 0) lines.splice(i, 1);
    },
  },
});
const { added, lowered } = cart.actions;
const store = configureStore({ reducer: { cart: cart.reducer } });
const selectTotal = s => s.cart.reduce((sum, l) => sum + byId(l.id).price * l.qty, 0);

function Shop() {
  const lines = useSelector(s => s.cart), total = useSelector(selectTotal), dispatch = useDispatch();
  return (
    <>
      {products.map(p => <button key={p.id} onClick={() => dispatch(added(p.id))}>Add {p.name}</button>)}
      <ul>
        {lines.map(l => (
          <li key={l.id}>
            <span>{byId(l.id).name} × {l.qty}</span>{' '}
            <button aria-label={'Less ' + byId(l.id).name} onClick={() => dispatch(lowered(l.id))}>−</button>
          </li>
        ))}
      </ul>
      <b>₹{total}</b>
    </>
  );
}

function App() { return <Provider store={store}><Shop /></Provider>; }
```
## More apps to practise
Tabs, a dialog that closes with Escape, a progress bar, a traffic light, infinite scroll, a table you can sort, a quiz with a timer, comments with answers, a kanban board, a grid like Excel. Build each one the same way: say the state, build the smallest thing, test the edges.
```quiz You have 10 minutes left. The app works, but the code is one long component. What do you do first?
* Test the edges, and say what you would split | A working app with known limits is worth more than nice code with a bug.
- Split everything into files | You risk breaking what works, and nobody sees the gain in time.
- Add animations | Nobody asked for them.
```
?* How do you start a machine coding task?
I ask about unclear points, name the state and the components aloud, and build the smallest version that works. Then I add the rest, step by step.
? What do interviewers look for?
Whether it works, little and right state, clear names, small components, clean-up in effects, keyboard and labels, and how you talk about your decisions.
? How do you close a dialog properly?
With Escape, a click outside and a button. The focus moves into the dialog and later goes back. The native `<dialog>` element does most of this. `createPortal` draws it at the end of the page, outside of its parent's borders.
? How would you make the to-do list survive a reload?
Read `localStorage` in the function for the first state, and write in an effect when the list changes.
?+ How would you sort and filter a table with 10,000 rows?
Sort and filter while rendering, kept with `useMemo`, and draw only the visible rows. If the data is even bigger, let the server do it.
?+ What if you don't finish?
Say early what you leave out and how you would do it. That shows planning. Silence doesn't.

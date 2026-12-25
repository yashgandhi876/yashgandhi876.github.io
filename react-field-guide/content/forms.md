= Two ways to run a guest book. Either a clerk writes down every word you say and shows you the page (**controlled**). Or you write yourself, and the clerk reads the page at the end (**uncontrolled**).
## Controlled: React holds the text
```jsx The page follows each key
function App() {
  const [name, setName] = useState('');

  return (
    <>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="your name" />
      <p>{name ? `Hello, ${name}! ${name.length} letters.` : 'Who are you?'}</p>
      <button disabled={name.length < 2}>Go on</button>
    </>
  );
}
```
The circle: you type, `onChange` sets the state, React renders, and the field shows `value`. React's `onChange` fires at **every key**, not only when you leave the field.
@demo control
```jsx? A value without onChange: the field is frozen
function App() {
  return <input value="try to change me" />;
}
```
## Uncontrolled: the page holds the text
The browser keeps the text itself. You read it when you need it, for example when the form is sent.
```jsx Read everything at the end
function App() {
  const [order, setOrder] = useState(null);

  function send(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setOrder(Object.fromEntries(data));
  }

  return (
    <form onSubmit={send}>
      <input name="drink" defaultValue="Tea" />
      <input name="cups" type="number" defaultValue="2" />
      <button>Order</button>
      {order && <p>{order.cups} × {order.drink}</p>}
    </form>
  );
}
```
Use `defaultValue` for the first text. With `value`, React would take over.
| | Controlled | Uncontrolled |
|---|---|---|
| Who holds the text | React state | the browser |
| Start text | `value` | `defaultValue` |
| Good for | help while typing, fields that depend on each other | simple forms, files, very big forms |
| Renders at each key | yes | no |
A file field `<input type="file">` is always uncontrolled, because only the user may choose a file.
## Many fields, one function
```jsx One object, and the name of the field decides
function App() {
  const [form, setForm] = useState({ city: 'Pune', size: 'M', gift: false });
  const change = e => {
    const { name, type, value, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  return (
    <>
      <input name="city" value={form.city} onChange={change} />
      <select name="size" value={form.size} onChange={change}>
        <option>S</option><option>M</option><option>L</option>
      </select>
      <label><input name="gift" type="checkbox" checked={form.gift} onChange={change} /> a gift</label>
      <p>{form.city}, {form.size}{form.gift && ', wrapped as a gift'}</p>
    </>
  );
}
```
`[name]: …` uses the value of `name` as the key. A checkbox has `checked`, not `value`. A `<select>` in React has a `value` too.
## Say what is wrong, at the right time
Errors follow from the values, so calculate them. What you do need to remember is which fields the person has already left.
```jsx An error only after leaving the field
function App() {
  const [email, setEmail] = useState('');
  const [left, setLeft] = useState(false);
  const error = !email ? 'We need your email.' : !email.includes('@') ? 'An email has an @.' : '';

  return (
    <>
      <label>Email
        <input value={email} onChange={e => setEmail(e.target.value)} onBlur={() => setLeft(true)}
          aria-invalid={left && !!error} aria-describedby="err" />
      </label>
      <p id="err" className="bad">{left && error}</p>
    </>
  );
}
```
> Checks in the browser help the user. The server must check again, because anybody can send it anything.
## Actions: forms that send something
Since React 19 you can give a form a function. React calls it with the data, knows that it is running, and empties an uncontrolled form after success.
```jsx useActionState: result, action, waiting
async function join(previous, data) {
  await new Promise(ok => setTimeout(ok, 800));
  const email = data.get('email');
  if (!email.includes('@')) return { error: 'That is not an email.' };
  return { ok: `Welcome, ${email}` };
}

function App() {
  const [state, action, waiting] = useActionState(join, {});

  return (
    <form action={action}>
      <input name="email" placeholder="email" />
      <button disabled={waiting}>{waiting ? 'Sending…' : 'Join'}</button>
      <p className={state.error ? 'bad' : ''}>{state.error || state.ok}</p>
    </form>
  );
}
```
| Hook | Gives you |
|---|---|
| `useActionState` | the last result, the action for the form, and “is it running” |
| `useFormStatus` | “is it running”, for a button component **inside** the form |
| `useOptimistic` | a value to show now, while the server is still thinking |
```jsx useOptimistic: show it at once, take it back if it fails
const send = text => new Promise((ok, no) => setTimeout(() => text.includes('bad') ? no() : ok(), 900));

function App() {
  const [list, setList] = useState(['Hello']);
  const [shown, addNow] = useOptimistic(list, (old, text) => [...old, `${text} (sending…)`]);

  async function action(data) {
    const text = data.get('text');
    addNow(text);
    try { await send(text); setList(l => [...l, text]); } catch { console.log('Not sent, so it disappears again.'); }
  }

  return (
    <form action={action}>
      {shown.map((t, i) => <p key={i}>{t}</p>)}
      <input name="text" defaultValue="Good tea" /> <button>Send</button>
    </form>
  );
}
```
For big forms many teams use **React Hook Form** (mostly uncontrolled, so few renders) together with **Zod** (rules for the data).
```task f1 | Show `12 left` under the field: 20 letters are allowed, and the number goes down while typing. With more than 20 letters the button is disabled.
hint: One state for the text. The rest follows from it.
test: eq(text('p'), '20 left', 'At the start'); await type('textarea', 'Good tea'); eq(text('p'), '12 left', 'After typing “Good tea”'); ok(!$('button').disabled, 'With 8 letters the button must work.')
test: await type('textarea', 'x'.repeat(21)); eq(text('p'), '-1 left', 'With 21 letters'); ok($('button').disabled, 'With 21 letters the button must be disabled.')
start:
function App() {
  return (
    <>
      <textarea />
      <p>20 left</p>
      <button>Send</button>
    </>
  );
}
sol:
function App() {
  const [text, setText] = useState('');
  const left = 20 - text.length;

  return (
    <>
      <textarea value={text} onChange={e => setText(e.target.value)} />
      <p>{left} left</p>
      <button disabled={left < 0}>Send</button>
    </>
  );
}
```
```task f2 | Log in. Both fields are needed. Without one, show `Fill in both fields` in a paragraph. Otherwise show `Welcome, Asha`. The page must not reload.
hint: onSubmit on the form, e.preventDefault(), and new FormData(e.currentTarget). Or two controlled fields.
test: await submit(); eq(text('p'), 'Fill in both fields', 'Empty form')
test: await type('[name=user]', 'Asha'); await submit(); eq(text('p'), 'Fill in both fields', 'Without a password'); await type('[name=user]', 'Asha'); await type('[name=pass]', 'secret'); await submit(); await sleep(50); eq(text('p'), 'Welcome, Asha', 'With both fields')
start:
function App() {
  const [message, setMessage] = useState('');

  return (
    <form>
      <input name="user" />
      <input name="pass" type="password" />
      <button>Log in</button>
      <p>{message}</p>
    </form>
  );
}
sol:
function App() {
  const [message, setMessage] = useState('');

  function login(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const user = data.get('user');
    setMessage(user && data.get('pass') ? `Welcome, ${user}` : 'Fill in both fields');
  }

  return (
    <form onSubmit={login}>
      <input name="user" />
      <input name="pass" type="password" />
      <button>Log in</button>
      <p>{message}</p>
    </form>
  );
}
```
```quiz You want to show “password too short” while somebody types. Which way fits?
* Controlled | The text is in the state at each key, so you can calculate the message.
- Uncontrolled | You would only see the text when you read the field, for example at the end.
- Both the same | An uncontrolled field doesn't make the component render while typing.
```
?* What is the difference between controlled and uncontrolled components?
In a controlled field, React state holds the text (`value` and `onChange`). In an uncontrolled one, the browser holds it, and you read it with a ref or `FormData`. Controlled is good for live help. Uncontrolled is less code and fewer renders.
?* How do you handle many inputs with one handler?
Give each field a `name`, keep one object in the state, and write `setForm({ ...form, [e.target.name]: e.target.value })`. For a checkbox use `checked`.
? Why does my input not accept any typing?
It has a `value` but no `onChange` that sets the state. React always shows `value`. Use `defaultValue` if you don't want to control it.
? What does the warning “changing an uncontrolled input to be controlled” mean?
`value` was `undefined` first and got a text later. Start the state with an empty text: `useState('')`.
? What do form actions in React 19 bring?
`<form action={fn}>` calls your function with the data. `useActionState` gives the result and the waiting state, and `useFormStatus` tells a button inside that the form is being sent. Before, you wrote that with three `useState` by hand.
? What is an optimistic update?
You show the result before the server has answered, because it nearly always works. If it fails, you take it back and say so. Good for a like, bad for a payment.
?+ Why do teams use React Hook Form?
A big controlled form renders at each key. This library leaves the text in the browser and only updates what needs it. It also brings rules, errors and “which field was touched”.
?+ Is checking the input in the browser enough?
No. It is only comfort. Anyone can call your server without your page, so the server must check everything again.

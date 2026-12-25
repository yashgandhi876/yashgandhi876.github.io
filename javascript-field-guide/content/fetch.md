= `fetch` sends a letter and gives you a buzzer. The buzzer tells you that an answer came, not that the answer is good news. You have to open the envelope and read it.
## A careful request
```page A careful request
async function getOrders(signal) {
  const response = await fetch('/api/orders', { signal });
  if (!response.ok) throw new Error(`Server said ${response.status}`);   // fetch won't do this for you
  return response.json();
}
const stop = new AbortController();
button.onclick = () => stop.abort();           // the user changed their mind
try {
  show(await getOrders(AbortSignal.any([stop.signal, AbortSignal.timeout(5000)])));
} catch (error) {
  if (error.name !== 'AbortError') showError(error);
}
```
! `fetch` only rejects when the network fails. A 404 or a 500 still counts as a success, so check `response.ok` yourself.
## Where to keep data
| | Size | Lives until | Sent to the server? |
|---|---|---|---|
| Cookie | About 4 KB | The date you set | Yes, with matching requests |
| `localStorage` | About 5 MB | Somebody clears it | No |
| `sessionStorage` | About 5 MB | The tab closes | No |
| IndexedDB | Large | Somebody clears it | No |
Web storage keeps only text, so use `JSON.stringify` and `JSON.parse`. Any script on the page can read it, so never put secrets there. The [JWT Field Guide](https://yashgandhi.app/jwt-field-guide/#store) explains where login tokens should live.
## Same origin and CORS
**Same-origin policy:** by default a page may only read answers from its own address (same protocol, host and port). **CORS** is how another server says “this page may read my answers”. The server sets it, not your code.
## XSS
**XSS** is when an attacker’s text runs as code in your page. The usual cause is this:
```page Never put a stranger’s text into innerHTML
box.innerHTML = comment;       // dangerous: <img src=x onerror="steal()"> would run
box.textContent = comment;     // safe: shown as plain letters
```
## Practice
```quiz fetch gets a 500 from the server. What happens?
* The promise is fulfilled, and response.ok is false | Right. You must look at ok yourself.
- The promise is rejected | It rejects only if no answer came at all.
- fetch tries again | It never does that by itself.
```
```task getjson | A careful fetch | medium
Write `getJson(fetch, url)`. It gives the data from the answer. If the server answers with an error, throw an `Error` with the message `'Server said 404'` (with the real number).
hint: await the response first. Look at response.ok. Then return response.json().
after: Handing fetch in as an argument makes the function easy to test. Here, the test uses a false one.
test: const fake = (status, data) => async () => ({ ok: status < 400, status, json: async () => data }); check('good answer', await getJson(fake(200, { tea: 1 }), '/tea'), { tea: 1 }); let why; try { await getJson(fake(404, {}), '/x'); } catch (e) { why = e.message; } check('404', why, 'Server said 404'); let own; try { await getJson(async () => { throw new TypeError('offline'); }, '/x'); } catch (e) { own = e.message; } check('no network', own, 'offline')
start:
async function getJson(fetch, url) {
  // your code
}
sol:
async function getJson(fetch, url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Server said ${response.status}`);
  return response.json();
}
```
```task latest | Only the latest answer counts | hard
In a search box, an old answer can arrive after a new one. `latest(ask, show)` gives a function `search(text)`. It calls `ask(text)`, which returns a promise, and passes the result to `show`, but only if no newer search was started.
hint: Count the searches in the closure. Remember your own number before the await, and compare it afterwards.
after: With a real fetch, also abort the old request: that saves work for the server.
test: const shown = []; const ask = t => wait(t === 'ch' ? 40 : 5, 'tea for ' + t); const search = latest(ask, r => shown.push(r)); search('ch'); search('chai'); await wait(80); check('the old answer is ignored', shown, ['tea for chai']); search('green'); await wait(30); check('later searches work', shown.length, 2)
start:
function latest(ask, show) {
  // your code
}
sol:
function latest(ask, show) {
  let newest = 0;
  return async text => {
    const mine = ++newest;
    const result = await ask(text);
    if (mine === newest) show(result);
  };
}
```
? How do you cancel a request?
Create an `AbortController`, pass `controller.signal` to `fetch`, and call `controller.abort()`. The fetch rejects with an `AbortError`. For a time limit, use `AbortSignal.timeout(5000)`.
? How do you avoid a race condition in a search box?
An old, slow answer may arrive after a new one. Abort the previous request before sending the next, or number the requests and ignore answers that aren’t for the latest. Debounce lowers the number but doesn’t solve the race.
?* What is the difference between cookies, localStorage and sessionStorage?
Cookies are small (about 4 KB), have an end date and go to the server with requests. `localStorage` (about 5 MB) stays until it is cleared. `sessionStorage` ends with the tab. Scripts can read both storages, but not `HttpOnly` cookies.
?* What is CORS?
A page may normally read answers only from its own origin: protocol, host and port. With CORS headers a server says which other origins may read its answers. For less simple requests, the browser first asks with an `OPTIONS` request, the preflight. You fix a CORS error on the server.
?* How do you prevent XSS?
Never treat a user’s text as code. Use `textContent`, or a framework that escapes for you. If you must show HTML, clean it with a known library such as DOMPurify. Add a Content-Security-Policy, and keep tokens in `HttpOnly` cookies.
? Does fetch reject on a 404?
No. It rejects only when the request itself fails, for example without a network. Check `response.ok` or `response.status` yourself.

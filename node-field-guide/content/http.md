= A letter comes in: who sends it, what they want, and maybe something in the envelope. A letter goes out: a number that says how it went, some labels, and the contents. That is all a web server does. **Express** is the assistant who sorts the letters.
## A server without any package
```node Node can do this alone
import http from 'node:http';

const server = http.createServer((req, res) => {
  console.log(req.method, req.url);
  if (req.url === '/tea') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ name: 'Masala', price: 120 }));
  } else {
    res.statusCode = 404;
    res.end('not here');
  }
});

server.listen(3000);
//> GET /tea
//> GET /coffee
```
The lines with `//>` are the requests that the practice box sends to your server. You can change them.
With ten addresses this becomes a long chain of `if`. You would also have to read the body and take the address apart by hand. That is what Express is for.
## The same with Express
```node Routes: a method, a path, a function
import express from 'express';
const app = express();

app.get('/tea', (req, res) => {
  res.json({ name: 'Masala', price: 120 });
});

app.listen(3000);
//> GET /tea
//> POST /tea
//> GET /coffee
```
Express gives 404 by itself when no route fits. Express is thin: `req` and `res` are the objects of `node:http` with some extra methods.
## What comes in
| You want | Read | Example |
|---|---|---|
| Part of the path | `req.params` | `/tea/:id` with `/tea/7` gives `'7'` |
| After the `?` | `req.query` | `?page=2` gives `'2'` |
| The contents | `req.body` | needs `express.json()` |
| A label | `req.get('Authorization')` | upper or lower case doesn't matter |
```node Everything a request brings
import express from 'express';
const app = express();
app.use(express.json());

app.post('/tea/:id/order', (req, res) => {
  res.status(201).json({
    id: req.params.id,
    cups: req.body.cups,
    gift: req.query.gift,
    type: typeof req.params.id,
  });
});
app.listen(3000);
//> POST /tea/7/order?gift=yes {"cups":2}
//> POST /tea/7/order {"cups":
```
Look at `type`: parts of the path and of the query are **always texts**. And the second request shows that broken JSON is answered with 400 before your function runs.
! Without `app.use(express.json())`, `req.body` is `undefined`. This is the most common first mistake.
## What goes out
| Method | Does |
|---|---|
| `res.json(value)` | sends JSON |
| `res.send(text)` | sends text or HTML |
| `res.status(404)` | sets the number; send something after it |
| `res.sendStatus(204)` | sets the number and sends |
| `res.redirect('/new')` | “go there instead” |
| `res.sendFile(path)` | sends a file as a stream |
```node Exactly one answer
import express from 'express';
const app = express();

app.get('/two', (req, res) => {
  if (!req.query.name) res.status(400).send('name is missing');   // return is missing
  res.send('hello ' + req.query.name);
});
app.listen(3000);
//> GET /two
```
“Cannot set headers after they are sent” is a message you will meet. It means: this request already had an answer. The cure is `return res.status(400)…`.
And the other way round: if you never answer, the browser waits and waits.
```node Nobody answers
import express from 'express';
const app = express();
app.get('/quiet', (req, res) => { console.log('I got it, but I say nothing'); });
app.listen(3000);
//> GET /quiet
```
## The order counts
Express goes through the routes from top to bottom and takes the first one that fits.
@demo router
```node A route that is never reached
import express from 'express';
const app = express();

app.get('/tea/:id', (req, res) => res.send('one tea: ' + req.params.id));
app.get('/tea/best', (req, res) => res.send('the best tea'));

app.listen(3000);
//> GET /tea/best
```
Put fixed paths before those with `:`.
## Routers: one file per subject
```node A small app inside the app
import express from 'express';

const teas = express.Router();
teas.get('/', (req, res) => res.json(['Masala', 'Green']));
teas.get('/:id', (req, res) => res.json({ id: req.params.id }));

const app = express();
app.use('/teas', teas);          // everything in it starts with /teas
app.listen(3000);
//> GET /teas
//> GET /teas/2
```
> `req.params` is for *which one*, `req.query` for *how to show it*, `req.body` for *new data*.
```task h1 | Build `GET /hello/:name`. It answers with JSON `{ "text": "Hello Asha" }`. With `?loud=yes` the text is in capital letters.
hint: req.params.name and req.query.loud. Build the text first, then change it.
test: eq((await http('GET', '/hello/Asha')).json, { text: 'Hello Asha' }, 'GET /hello/Asha')
test: eq((await http('GET', '/hello/Ben?loud=yes')).json, { text: 'HELLO BEN' }, 'GET /hello/Ben?loud=yes'); eq((await http('GET', '/hello/Ben?loud=no')).json, { text: 'Hello Ben' }, 'GET /hello/Ben?loud=no')
start:
import express from 'express';
const app = express();

app.listen(3000);
//> GET /hello/Asha
sol:
import express from 'express';
const app = express();

app.get('/hello/:name', (req, res) => {
  let text = `Hello ${req.params.name}`;
  if (req.query.loud === 'yes') text = text.toUpperCase();
  res.json({ text });
});

app.listen(3000);
//> GET /hello/Asha
```
```task h2 | Two mistakes: `/teas/count` gives the wrong answer, and an unknown tea is answered twice. Repair both.
hint: The fixed path goes first. After the 404 the function must stop: return.
test: eq((await http('GET', '/teas/count')).json, { count: 2 }, 'GET /teas/count')
test: const r = await http('GET', '/teas/9'); eq([r.status, r.json], [404, { error: 'no such tea' }], 'GET /teas/9'); eq((await http('GET', '/teas/1')).json, { id: 1, name: 'Masala' }, 'GET /teas/1'); ok(!rows.some(r => r.err), 'There is still an error in the log.')
start:
import express from 'express';
const app = express();
const teas = [{ id: 1, name: 'Masala' }, { id: 2, name: 'Green' }];

app.get('/teas/:id', (req, res) => {
  const tea = teas.find(t => t.id === Number(req.params.id));
  if (!tea) res.status(404).json({ error: 'no such tea' });
  res.json(tea);
});
app.get('/teas/count', (req, res) => res.json({ count: teas.length }));

app.listen(3000);
//> GET /teas/count
//> GET /teas/9
sol:
import express from 'express';
const app = express();
const teas = [{ id: 1, name: 'Masala' }, { id: 2, name: 'Green' }];

app.get('/teas/count', (req, res) => res.json({ count: teas.length }));
app.get('/teas/:id', (req, res) => {
  const tea = teas.find(t => t.id === Number(req.params.id));
  if (!tea) return res.status(404).json({ error: 'no such tea' });
  res.json(tea);
});

app.listen(3000);
//> GET /teas/count
//> GET /teas/9
```
```quiz GET /tea/5?size=big. What is req.params.id === 5?
* false | Parts of the path are texts: '5' is not 5.
- true | You have to change it yourself: Number(req.params.id).
- an error | There is an id, it is only a text.
```
?* What is Express, and why use it?
A thin layer over `node:http`. It brings routes, middleware and helpers such as `res.json`. You could do it by hand, but you would write the same code in each project.
?* What is the difference between `req.params`, `req.query` and `req.body`?
`params` are named parts of the path, `query` is what follows the `?`, `body` is the contents and needs a parser such as `express.json()`.
?* What does “Cannot set headers after they are sent” mean?
The code tried to answer the same request twice. Usually a `return` is missing after an early answer.
? What is the difference between `res.send` and `res.json`?
`send` takes texts, Buffers or objects and guesses the type. `json` always makes JSON, also from `null` or a number.
? What is `express.Router`?
A small app with its own routes and middleware. You hang it under a path. So each subject gets its own file.
? What is the difference between `app.use` and `app.get`?
`use` runs for each method and for every path that begins with the given one. `get` is only for GET and only for the whole path.
? What changed in Express 5?
A failed async function goes to the error handler by itself. The wildcard needs a name: `/files/*path`. `req.query` can only be read. Old forms such as `res.send(404, …)` are gone.
?+ Express, Fastify or NestJS?
Express is the best known and has a package for everything. Fastify is faster and checks inputs with a schema. NestJS brings a fixed structure for big teams, and uses one of the other two inside.

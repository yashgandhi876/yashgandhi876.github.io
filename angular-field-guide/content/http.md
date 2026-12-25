= When you order food, three things can happen: it is on the way, it is there, or something went wrong. A good app shows all three. Most bad ones only think of the second.
## httpResource: ask, and get signals back
`httpResource` loads data and gives you signals for everything you need to show: the value, whether it is loading, and the error. When a signal in the address changes, it loads again and drops the old request.
```ng Loading, error and data
@Component({
  selector: 'app-root',
  template: `
    <button (click)="path.set('products')">Products</button>
    <button (click)="path.set('users')">People</button>
    <button (click)="path.set('broken')">Broken</button>
    @if (list.isLoading()) {
      <p>Loading…</p>
    } @else if (list.error()) {
      <p class="error">That didn't work.</p> <button (click)="list.reload()">Try again</button>
    } @else {
      @for (x of list.value(); track x.id) { <li>{{ x.name }}</li> } @empty { <p>Nothing found.</p> }
    }
  `,
})
export class App {
  path = signal('products');
  list = httpResource<{ id: number; name: string }[]>(() => `/api/${this.path()}`, { defaultValue: [] });
}
```
The practice pages have a small pretend server with `/api/products` and `/api/users`. It takes a moment to answer, like a real one.
@demo remote
! When the resource has an error, reading `value()` **throws**. So ask for `error()` first, or use `hasValue()`.
`resource` is the general form for anything that gives a promise. `httpResource` is for **reading**. To create, change or delete, use `HttpClient`: a write should happen because somebody pressed a button, not because a signal changed.
## HttpClient
```ng Add something on the server
@Component({
  selector: 'app-root',
  template: `
    <button (click)="add()" [disabled]="busy()">Add Lemon Tea</button>
    @for (p of list.value(); track p.id) { <li>{{ p.name }}</li> }
  `,
})
export class App {
  private http = inject(HttpClient);
  list = httpResource<{ id: number; name: string }[]>(() => '/api/products', { defaultValue: [] });
  busy = signal(false);

  add() {
    this.busy.set(true);
    this.http.post('/api/products', { name: 'Lemon Tea', price: 150 })
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({ next: () => this.list.reload(), error: () => console.log('Could not save') });
  }
}
```
`HttpClient` returns an observable. It is cold: **without `subscribe`, no request is sent**. This is the most common beginner's bug.
| Method | For | Safe to repeat? |
|---|---|---|
| `get` | read | yes |
| `post` | create | no, you may create two |
| `put` | replace completely | yes |
| `patch` | change some fields | depends on the change |
| `delete` | remove | yes |
The type in `get<Product[]>` is a promise that **you** make to TypeScript. Nobody checks it when the data arrives. If the server is not under your control, check the shape yourself.
## When it fails
An `HttpErrorResponse` with status `0` means that the server was not reached: no network, or blocked by the browser (CORS). A status from 400 means a mistake in the request, from 500 a problem on the server. Trying again makes sense for 0 and 503, not for 400 or 404.
```ng Try three times, then give up kindly
@Component({ selector: 'app-root', template: `<p>{{ text() }}</p>` })
export class App {
  private http = inject(HttpClient);
  text = toSignal(this.http.get('/api/broken').pipe(
    tap({ error: e => console.log('failed with', e.status) }),
    retry({ count: 2, delay: 200 }),
    map(() => 'Here it is'),
    catchError(() => of('Please try later.')),
  ), { initialValue: 'Loading…' });
}
```
## Interceptors
An **interceptor** stands between your app and the network. Every request goes through it on the way out, and every answer on the way back. So things that concern all requests are written once: a login token, logging, a loading bar, one place for errors.
@fig intercept
```ng Add a token to every request
export const auth: HttpInterceptorFn = (req, next) => {
  console.log('→', req.method, req.url);
  return next(req.clone({ setHeaders: { Authorization: 'Bearer abc123' } })).pipe(
    tap(e => { if (e instanceof HttpResponse) console.log('←', e.status); }),
  );
};

@Component({ selector: 'app-root', template: `<p>{{ who.value()?.name }}</p>` })
export class App { who = httpResource<{ name: string }>(() => '/api/users/1'); }

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([auth]))],
};
```
A request can't be changed, so you `clone` it. Several interceptors run in the order of the list, and in the opposite order for the answer.
! Send your token only to your own server. An interceptor sees requests to other addresses too. Compare the URL first.
```task h1 | Show the names of the people. While loading, show `Loading…`. If it fails, show `Sorry` in an element with the class `error`.
hint: httpResource with isLoading(), error() and value(). Ask for the error before you read the value.
test: eq(text('p'), 'Loading…', 'Right after the start'); await sleep(300); eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'After loading'); ok(!/Loading/.test(text()), '“Loading…” should go away.')
test: failNext(1); await click('Reload'); await sleep(300); eq(text('.error'), 'Sorry', 'When the server fails'); await click('Reload'); await sleep(300); eq(texts('li').length, 3, 'Names after another reload')
start:
interface Person { id: number; name: string }

@Component({
  selector: 'app-root',
  template: `
    <button (click)="people.reload()">Reload</button>
  `,
})
export class App {
  people = httpResource<Person[]>(() => '/api/users');
}
sol:
interface Person { id: number; name: string }

@Component({
  selector: 'app-root',
  template: `
    <button (click)="people.reload()">Reload</button>
    @if (people.isLoading()) {
      <p>Loading…</p>
    } @else if (people.error()) {
      <p class="error">Sorry</p>
    } @else {
      @for (p of people.value(); track p.id) { <li>{{ p.name }}</li> }
    }
  `,
})
export class App {
  people = httpResource<Person[]>(() => '/api/users');
}
```
```task h2 | Write the interceptor `lang`. It adds the header `Accept-Language` with the value `hi` to every request to `/api/`, and leaves other addresses alone.
hint: if (!req.url.startsWith('/api/')) return next(req);
test: await sleep(400); const a = asked.find(x => x.url.startsWith('/api')), b = asked.find(x => !x.url.startsWith('/api')); ok(a && b, 'Both requests should still be sent.')
test: const a = asked.find(x => x.url.startsWith('/api')), b = asked.find(x => !x.url.startsWith('/api')); eq(a.headers['Accept-Language'], 'hi', 'The header for /api/users'); ok(!b.headers['Accept-Language'], 'The request to the other address should have no such header.')
start:
export const lang: HttpInterceptorFn = (req, next) => {
  return next(req);
};

@Component({ selector: 'app-root', template: `<p>{{ a.value()?.length }} people</p>` })
export class App {
  a = httpResource<unknown[]>(() => '/api/users');
  b = httpResource<unknown[]>(() => '/other/products');
}

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([lang]))],
};
sol:
export const lang: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  return next(req.clone({ setHeaders: { 'Accept-Language': 'hi' } }));
};

@Component({ selector: 'app-root', template: `<p>{{ a.value()?.length }} people</p>` })
export class App {
  a = httpResource<unknown[]>(() => '/api/users');
  b = httpResource<unknown[]>(() => '/other/products');
}

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([lang]))],
};
```
```quiz You call http.post(…) in a click handler, but nothing shows up in the network tab. Why?
* Nobody subscribed | The observable is cold. Without `subscribe` there is no request.
- The body is empty | An empty body would still be sent.
- post needs an interceptor | Interceptors are optional.
```
?* What is an HTTP interceptor?
A function that every request and answer passes through. Typical uses are tokens, logging, a loading indicator, retries and one place for errors.
?* What is the difference between `httpResource` and `HttpClient`?
`httpResource` is for reading: it loads by itself when its signals change and gives signals for value, loading and error. `HttpClient` returns observables and is the right tool for writes and for streams with operators.
?* How do you handle errors from the server?
Close to the screen: show a message and a way to try again. For all requests: an interceptor, for example to go to the login page at 401. Retry only what is safe to repeat.
? Why do you have to clone a request?
Requests can't be changed. So a retry starts from the same request, and one interceptor can't secretly change what another one saw.
? How do you make two requests at the same time?
`forkJoin([a$, b$])`, which waits for both. With `httpResource`, two resources load side by side on their own. If the second needs the result of the first, `switchMap`.
? Does Angular check that the answer has the right type?
No. `get<User>` is only for TypeScript. `httpResource` has a `parse` option, where you can check the data with a schema library.
? What is a token refresh, and what is tricky about it?
At 401, an interceptor gets a new token and repeats the request. If ten requests fail together, only one refresh may run, and the others wait for it.
?+ What does status 0 mean?
The browser got no usable answer: offline, wrong address, or CORS. The server's log may even show a success.
?+ What changed in the HTTP client in version 22?
It uses the browser's `fetch` by default. `withXhr()` switches back to the older way, for example to show the progress of an upload.

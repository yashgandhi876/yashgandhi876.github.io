= A promise is a parcel: it arrives once. An **observable** is a newspaper subscription: something can arrive today, tomorrow and next week, until you cancel it. **RxJS** is the library with the tools for such streams.
## Subscribe, receive, stop
```ng Nothing happens until somebody subscribes
@Component({ selector: 'app-root', template: `<p>Look at the messages.</p>` })
export class App {
  constructor() {
    const three = new Observable<number>(o => {
      console.log('start');
      o.next(1); o.next(2);
      o.complete();
    });
    console.log('made, but nobody listens');
    three.subscribe({ next: v => console.log('got', v), complete: () => console.log('done') });
  }
}
```
Three things can arrive: a value (`next`), as many as you like, and then either `error` or `complete`. After those two, nothing more comes. A `$` at the end of a name, as in `clicks$`, is a habit that says “this is a stream”.
| | Promise | Observable |
|---|---|---|
| Values | one | none, one or many |
| Starts | at once | when somebody subscribes |
| Can be cancelled | no | yes, by unsubscribing |
## Operators: a line of small machines
With `pipe` you put operators one after the other. Each takes a stream and gives a new one.
```ng Only even numbers, doubled
@Component({
  selector: 'app-root',
  imports: [AsyncPipe],
  template: `<p>{{ n$ | async }}</p>`,
})
export class App {
  n$ = interval(300).pipe(
    filter(n => n % 2 === 0),
    map(n => n * 2),
    take(5),
    tap(n => console.log(n)),
  );
}
```
| Operator | Does |
|---|---|
| `map`, `filter` | change each value, keep some values |
| `tap` | look at a value without changing it |
| `debounceTime(300)` | wait until it was quiet for 300 ms |
| `distinctUntilChanged` | skip a value that equals the one before |
| `startWith`, `scan` | begin with a value, keep a running result |
| `combineLatest`, `forkJoin` | the latest of several, or all of them when finished |
| `catchError`, `retry` | deal with an error, try again |
| `shareReplay(1)` | many listeners, one source, and the last value for latecomers |
## The four maps
This is the most asked RxJS question. A value comes in, and for each one you start a **new** stream, usually a request. What happens if the next value comes before the request is finished?
@demo marbles
| Operator | The rule | Use it for |
|---|---|---|
| `switchMap` | drop the old one, take the new one | search while typing, changing the page |
| `mergeMap` | all at the same time | independent things: upload ten files |
| `concatMap` | one after the other, in order | saves that must not overtake each other |
| `exhaustMap` | ignore new ones until this one is finished | a login or pay button |
! `switchMap` for saving is a mistake: a second click drops the answer of the first save. The server may have saved it or not, and you don't know.
## The classic: search while typing
```ng Watch which requests are cancelled
@Component({
  selector: 'app-root',
  template: `
    <input (input)="term$.next($any($event.target).value)" aria-label="Search" placeholder="try: tea">
    @for (p of found(); track p.id) { <li>{{ p.name }}</li> }
  `,
})
export class App {
  private http = inject(HttpClient);
  term$ = new Subject<string>();
  found = toSignal(this.term$.pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(q => q ? this.http.get<{ id: number; name: string }[]>('/api/products', { params: { q } }).pipe(catchError(() => of([]))) : of([])),
  ), { initialValue: [] });
}
```
Say it line by line in an interview:
1. `debounceTime`: don't ask at every key, wait for a pause.
2. `distinctUntilChanged`: don't ask twice for the same word.
3. `switchMap`: only the answer to the last word counts. A slow old answer can't overwrite a new one.
4. `catchError` **inside** the `switchMap`: one failed request doesn't end the search. Outside, the first error would stop the whole stream.
## Subjects
A **Subject** is a stream that you feed yourself with `next`. It has many listeners, like a radio station.
| Kind | A new listener gets |
|---|---|
| `Subject` | only what comes from now on |
| `BehaviorSubject` | the current value at once; it needs a start value |
| `ReplaySubject(n)` | the last n values |
```ng Who hears what?
@Component({ selector: 'app-root', template: `<p>Look at the messages.</p>` })
export class App {
  constructor() {
    const plain = new Subject<string>(), current = new BehaviorSubject('first');
    plain.next('A'); current.next('A');
    plain.subscribe(v => console.log('Subject:', v));
    current.subscribe(v => console.log('BehaviorSubject:', v));
    plain.next('B'); current.next('B');
  }
}
```
**Cold and hot.** An HTTP call is **cold**: every subscriber starts its own request. A Subject is **hot**: it sends, no matter who listens. Two `async` pipes on the same HTTP stream mean two requests. `shareReplay(1)` makes it one.
## Don't leave the tap running
If you subscribe to an endless stream and the component goes away, the stream continues. It holds the component in memory and does its work for nobody.
```ng Stop together with the component
@Component({ selector: 'app-live', template: `<p>Live</p>` })
export class Live {
  constructor() {
    interval(400).pipe(takeUntilDestroyed(), finalize(() => console.log('stopped')))
      .subscribe(n => console.log('tick', n));
  }
}

@Component({
  selector: 'app-root',
  imports: [Live],
  template: `<button (click)="on.set(!on())">Show or hide</button> @if (on()) { <app-live /> }`,
})
export class App { on = signal(true); }
```
> Best: don't subscribe yourself. `toSignal(stream$)` and the `async` pipe stop on their own. If you must subscribe, add `takeUntilDestroyed()`.
## Signals and streams together
`toSignal(stream$)` turns a stream into a signal for the template. `toObservable(signal)` goes the other way, when you want `debounceTime` or `switchMap`. A simple rule: **time** questions with RxJS, **state** with signals.
```task r1 | A stream sends temperatures. Show only those above 30, as `31°`, and skip a value that is the same as the last one shown.
hint: filter, then distinctUntilChanged, then map.
test: await sleep(400); eq(logs, ['31°', '35°', '31°'], 'The messages')
start:
@Component({ selector: 'app-root', template: `<p>Look at the messages.</p>` })
export class App {
  constructor() {
    const temps$ = from([28, 31, 31, 29, 31, 35, 30, 31]);
    temps$.pipe(
    ).subscribe(t => console.log(t));
  }
}
sol:
@Component({ selector: 'app-root', template: `<p>Look at the messages.</p>` })
export class App {
  constructor() {
    const temps$ = from([28, 31, 31, 29, 31, 35, 30, 31]);
    temps$.pipe(
      filter(t => t > 30),
      distinctUntilChanged(),
      map(t => `${t}°`),
    ).subscribe(t => console.log(t));
  }
}
```
```task r2 | Two quick clicks pay twice. Choose the operator that ignores clicks while a payment is running. After it is finished, a new click works again.
hint: Which of the four maps ignores new values?
test: await click('Pay', 3); await sleep(250); eq(asked.length, 1, 'Requests after three quick clicks'); eq(text('p'), 'Payments: 1', 'After three quick clicks')
test: await click('Pay'); await sleep(250); eq(text('p'), 'Payments: 2', 'After a later click')
start:
@Component({
  selector: 'app-root',
  template: `<button (click)="pay$.next()">Pay</button><p>Payments: {{ count() }}</p>`,
})
export class App {
  private http = inject(HttpClient);
  pay$ = new Subject<void>();
  count = signal(0);

  constructor() {
    this.pay$.pipe(
      mergeMap(() => this.http.post('/api/products', { name: 'Payment' })),
    ).subscribe(() => this.count.update(n => n + 1));
  }
}
sol:
@Component({
  selector: 'app-root',
  template: `<button (click)="pay$.next()">Pay</button><p>Payments: {{ count() }}</p>`,
})
export class App {
  private http = inject(HttpClient);
  pay$ = new Subject<void>();
  count = signal(0);

  constructor() {
    this.pay$.pipe(
      exhaustMap(() => this.http.post('/api/products', { name: 'Payment' })),
    ).subscribe(() => this.count.update(n => n + 1));
  }
}
```
```task r3 | The search shows old answers: the answer to `t` comes after the answer to `tea`. Repair it, so that only the last word counts.
hint: One operator has the wrong name.
test: await type('input', 't'); await type('input', 'tea'); await sleep(700); eq(texts('li'), ['Masala Tea', 'Green Tea'], 'After typing t and quickly tea'); ok(asked.some(a => a.cancelled), 'The request for “t” should be cancelled.')
start:
@Component({
  selector: 'app-root',
  template: `
    <input (input)="term$.next($any($event.target).value)" aria-label="Search">
    @for (p of found(); track p.id) { <li>{{ p.name }}</li> }
  `,
})
export class App {
  private http = inject(HttpClient);
  term$ = new Subject<string>();
  found = toSignal(this.term$.pipe(
    mergeMap(q => this.http.get<{ id: number; name: string }[]>('/api/products', { params: { q } })),
  ), { initialValue: [] });
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <input (input)="term$.next($any($event.target).value)" aria-label="Search">
    @for (p of found(); track p.id) { <li>{{ p.name }}</li> }
  `,
})
export class App {
  private http = inject(HttpClient);
  term$ = new Subject<string>();
  found = toSignal(this.term$.pipe(
    switchMap(q => this.http.get<{ id: number; name: string }[]>('/api/products', { params: { q } })),
  ), { initialValue: [] });
}
```
```quiz Three saves must arrive at the server in the order of the clicks. Which operator?
* concatMap | The next one starts when the one before is finished.
- switchMap | It would drop the first two.
- mergeMap | All at once, and the order of arrival is luck.
- exhaustMap | It would ignore the second and third click.
```
?* What is the difference between a promise and an observable?
A promise gives one value and starts at once. An observable can give many, starts when you subscribe, and can be cancelled.
?* Explain `switchMap`, `mergeMap`, `concatMap` and `exhaustMap`.
They differ in what they do when a new value comes while the old work is still running. `switchMap` drops the old one, `mergeMap` runs all, `concatMap` queues, `exhaustMap` ignores the new one.
?* How do you prevent memory leaks with observables?
Use `toSignal` or the `async` pipe, which stop on their own. For a manual subscription, `takeUntilDestroyed()`. A single HTTP request ends by itself, but its answer may still arrive after the component is gone.
?* What is the difference between Subject and BehaviorSubject?
A BehaviorSubject has a current value and gives it to every new subscriber. A Subject only sends what comes after you subscribed.
?* Build a search box. What do you think of?
`debounceTime`, `distinctUntilChanged`, `switchMap`, error handling inside the `switchMap`, and showing loading, empty and error states.
? What are cold and hot observables?
Cold: each subscriber starts its own run, like an HTTP request. Hot: one source for everybody, like mouse moves or a Subject.
? What is the difference between `forkJoin` and `combineLatest`?
`forkJoin` waits until all are complete and gives the last values once. `combineLatest` gives a new result whenever one of them changes, after each has sent at least one value.
? Where do you put `catchError`?
Inside the inner stream, if the outer one should go on. After an error a stream is finished, so on the outside it would end everything.
? Is RxJS still needed when you have signals?
For state on the screen, signals are simpler. For time, cancelling, retries and several events together, RxJS is stronger. The router and HttpClient still use it.
?+ Why doesn't `forkJoin` ever send anything?
One of the streams doesn't complete, for example a BehaviorSubject. Add `take(1)` to it. If one completes without a value, `forkJoin` completes without a value too.
?+ What does `shareReplay` do, and what is the danger?
It shares one source among many subscribers and repeats the last values. With an endless source and without `refCount: true`, the source keeps running even when nobody listens.

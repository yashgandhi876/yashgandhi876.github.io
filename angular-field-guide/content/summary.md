Read this the evening before.
## The big picture
- An app is a **tree of components**. Class for data, template for the page.
- Data goes **down** with inputs, events go **up** with outputs.
- Shared state and logic live in **services**. `inject` gets them.
- **Signals** say what changed. Angular updates only the components that read them.
- The compiler turns templates into JavaScript while you build (AOT).
## Words you must be able to explain
| Word | In one line |
|---|---|
| signal | a value that knows its readers |
| `computed` | follows from signals, lazy and remembered |
| `effect` | runs after a change, for the world outside |
| `linkedSignal` | follows another signal, but can be set |
| injector | cupboard with objects; the search goes from the component up |
| OnPush | check only with a reason; the default since 22 |
| zoneless | no Zone.js; the default for new apps since 21 |
| hydration | HTML from the server becomes a living app |
| guard, resolver, interceptor | before a page opens, data before a page, around every request |
| pure pipe | runs again only for a different value |
## The four maps
| Operator | A new value while the old work runs | Example |
|---|---|---|
| `switchMap` | drops the old | search |
| `mergeMap` | both run | uploads |
| `concatMap` | waits in line | saves in order |
| `exhaustMap` | is ignored | pay button |
## One-line answers
- **Constructor or ngOnInit?** Inputs are only ready in `ngOnInit`.
- **`@if` or `[hidden]`?** `@if` removes and forgets, `[hidden]` hides and keeps.
- **Why `track`?** To recognise the same row again.
- **Subject or BehaviorSubject?** The second one has a current value for newcomers.
- **Two instances of a service?** Somebody provided it again, in a component or a lazy route.
- **Why doesn't the page change?** You changed an object in place. Make a new one.
- **No request is sent?** Nobody subscribed.
- **ExpressionChanged…?** Something changes data while Angular draws it.
- **Memory leak?** `toSignal`, the `async` pipe or `takeUntilDestroyed()`.
- **Slow start?** Lazy routes, `@defer`, SSR. **Slow afterwards?** Signals, `computed`, `track`, shorter lists.
## Code to know by heart
```show Input, output, service, computed
@Component({
  selector: 'app-line',
  template: `{{ name() }} <button (click)="bought.emit()">Buy</button>`,
})
export class Line {
  name = input.required<string>();
  bought = output<void>();
}

@Service()
export class Cart {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();
  readonly total = computed(() => this._items().reduce((s, i) => s + i.price, 0));
  add(i: Item) { this._items.update(l => [...l, i]); }
}
```
```show The search box
results = toSignal(this.term$.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap(q => this.api.search(q).pipe(catchError(() => of([])))),
), { initialValue: [] });
```

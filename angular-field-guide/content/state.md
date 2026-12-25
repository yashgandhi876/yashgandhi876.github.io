= In a shared kitchen, everybody has their own cup, but there is only one shopping list on the fridge. If each person kept a private copy of the list, you would come home with four bottles of milk.
## Where does a value live?
**State** is everything your app has to remember. The first question is not “which library?” but “who needs this value?”.
@demo place
| The value | Lives in |
|---|---|
| needed by one component | a signal in that component |
| needed by a few close ones | their common parent, passed down |
| needed by far away parts | a service |
| should survive a reload or be in a link | the address (URL) |
| belongs to the server | the server; you only hold a copy, for example with `httpResource` |
> Keep state as low as possible, and write each fact down once. Everything that can be calculated is a `computed`, not a second signal.
## A small store
A service with signals is a **store**. Three rules make it a good one: the signal is private, outside code can only read, and every change has a name.
```ng A cart store
interface Line { id: number; name: string; price: number; qty: number }

@Service()
export class CartStore {
  private readonly _lines = signal<Line[]>([]);
  readonly lines = this._lines.asReadonly();
  readonly total = computed(() => this._lines().reduce((s, l) => s + l.price * l.qty, 0));

  add(p: { id: number; name: string; price: number }) {
    this._lines.update(ls => ls.some(l => l.id === p.id)
      ? ls.map(l => l.id === p.id ? { ...l, qty: l.qty + 1 } : l)
      : [...ls, { ...p, qty: 1 }]);
  }
  remove(id: number) { this._lines.update(ls => ls.filter(l => l.id !== id)); }
}

@Component({
  selector: 'app-root',
  template: `
    @for (p of products; track p.id) { <button (click)="cart.add(p)">+ {{ p.name }}</button> }
    @for (l of cart.lines(); track l.id) {
      <li>{{ l.qty }} × {{ l.name }} <button (click)="cart.remove(l.id)">Remove</button></li>
    }
    <p>Total: ₹{{ cart.total() }}</p>
  `,
})
export class App {
  cart = inject(CartStore);
  products = [{ id: 1, name: 'Tea', price: 120 }, { id: 2, name: 'Coffee', price: 250 }];
}
```
If the total is ever wrong, you look in one file. Nobody else can change the lines.
## When a library helps
**NgRx** follows the **Redux** idea: the whole state is one object, components send **actions** (“item added”), and pure functions, the **reducers**, make the next state. **Selectors** read from it, and **effects** talk to the server. Every step can be recorded and replayed.
That is a lot of structure. It pays off when many people work on state that many screens change. For most apps, services with signals are enough. **NgRx SignalStore** is a middle way: signals, with ready-made parts.
| | Service with signals | NgRx store |
|---|---|---|
| To write | little | much more |
| Who changed what? | search for the method | a log of all actions |
| Fits | most apps | large teams, complicated flows |
## Two kinds of components
- **Container** (smart): knows services, loads data, decides.
- **Presentational** (dumb): gets inputs, sends outputs, knows nothing about the app.
Most components should be of the second kind. They are easy to test and to use again.
## Folders by feature
```show Everything about orders is in one place
src/app/
  core/       one-time things: login, interceptors, layout
  shared/     small parts without knowledge of the shop: button, dialog, pipes
  orders/     pages, components, store and routes of orders
  products/
```
Sorting by feature beats sorting by type (`components/`, `services/`). You change orders in one folder, and it can be loaded lazily as one piece. A simple rule keeps it clean: features don't import from each other. What both need moves to `shared` or `core`.
For very large companies there are **micro frontends**: several apps, built and released separately, that look like one. They solve a problem of teams, not of code, and they cost speed and effort.
```task a1 | Close the store. From outside, `count` can be read but not set. Add the methods `increase()` and `reset()`, and let the component use them.
hint: private readonly _count = signal(0); readonly count = this._count.asReadonly();
test: await click('+', 3); eq(text('b'), '3', 'After pressing + three times'); await click('Reset'); eq(text('b'), '0', 'After Reset')
test: uses(/asReadonly\(\)|computed\(\(\)\s*=>\s*this\.\S+\(\)\)/, 'Give out a read-only signal, for example with asReadonly().'); not(/store\.count\.(set|update)/, 'The component should call the methods of the store.'); uses(/store\.increase\(\)/, 'Use store.increase() in the component.')
start:
@Service()
export class CounterStore {
  count = signal(0);
}

@Component({
  selector: 'app-root',
  template: `
    <b>{{ store.count() }}</b>
    <button (click)="store.count.set(store.count() + 1)">+</button>
    <button (click)="store.count.set(0)">Reset</button>
  `,
})
export class App { store = inject(CounterStore); }
sol:
@Service()
export class CounterStore {
  private readonly _count = signal(0);
  readonly count = this._count.asReadonly();
  increase() { this._count.update(n => n + 1); }
  reset() { this._count.set(0); }
}

@Component({
  selector: 'app-root',
  template: `
    <b>{{ store.count() }}</b>
    <button (click)="store.increase()">+</button>
    <button (click)="store.reset()">Reset</button>
  `,
})
export class App { store = inject(CounterStore); }
```
```task a2 | One fact is stored twice, so `Selected` shows the old price after a price change. Store only the id, and calculate the rest.
hint: selectedId is a signal, selected is a computed that searches the products.
test: await click('Tea'); eq(text('p'), 'Selected: Tea ₹120', 'After choosing tea'); await click('Prices up'); eq(text('p'), 'Selected: Tea ₹130', 'After the price change'); await click('Coffee'); eq(text('p'), 'Selected: Coffee ₹260', 'After choosing coffee')
start:
@Component({
  selector: 'app-root',
  template: `
    @for (p of products(); track p.id) { <button (click)="selected.set(p)">{{ p.name }}</button> }
    <button (click)="up()">Prices up</button>
    <p>Selected: {{ selected()?.name }} ₹{{ selected()?.price }}</p>
  `,
})
export class App {
  products = signal([{ id: 1, name: 'Tea', price: 120 }, { id: 2, name: 'Coffee', price: 250 }]);
  selected = signal<{ id: number; name: string; price: number } | undefined>(undefined);
  up() { this.products.update(l => l.map(p => ({ ...p, price: p.price + 10 }))); }
}
sol:
@Component({
  selector: 'app-root',
  template: `
    @for (p of products(); track p.id) { <button (click)="selectedId.set(p.id)">{{ p.name }}</button> }
    <button (click)="up()">Prices up</button>
    <p>Selected: {{ selected()?.name }} ₹{{ selected()?.price }}</p>
  `,
})
export class App {
  products = signal([{ id: 1, name: 'Tea', price: 120 }, { id: 2, name: 'Coffee', price: 250 }]);
  selectedId = signal(0);
  selected = computed(() => this.products().find(p => p.id === this.selectedId()));
  up() { this.products.update(l => l.map(p => ({ ...p, price: p.price + 10 }))); }
}
```
```quiz The search word and the page number of a product list: where do they belong?
* In the address | Back, reload and sharing the link all work by themselves.
- In a service | It is lost at a reload, and a link can't carry it.
- In localStorage | Two tabs would disturb each other, and a link still doesn't carry it.
```
?* How do you manage state in Angular?
As close as possible to where it is needed: component, parent, service, URL. Shared state goes into a service with private signals, read-only outputs and named methods. A library only when the flows get complicated.
?* When would you use NgRx?
When many screens change the same state, several teams work on it, and a record of every change is worth the extra code. For a simple app it is too much.
? Explain the Redux pattern.
One state object that can only be read. Actions describe what happened, reducers calculate the next state without side effects, and components read through selectors.
?* What is the difference between smart and dumb components?
Smart ones know services and load data. Dumb ones only have inputs and outputs. Dumb ones are easy to test and reuse.
? How do you structure a large Angular app?
By feature, each with lazy routes. Shared parts know nothing about features. Features don't import each other. Often a monorepo tool such as Nx checks these rules.
? Why should derived data not be stored?
Two copies of one fact will differ one day. A `computed` is always right.
? How do two components without a common parent nearby talk to each other?
Through a service that both inject, with a signal for state or a Subject for events.
?+ What is an optimistic update?
You show the change at once and send it afterwards. If the server refuses, you take it back and tell the user. The app feels fast, but you have to handle the way back.
?+ What are micro frontends, and what do they cost?
Separately built and released parts of one app. Teams become independent, but you pay with bigger downloads, version conflicts and a harder job to keep the look the same.

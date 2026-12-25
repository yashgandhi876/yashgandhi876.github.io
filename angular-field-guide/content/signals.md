= Think of a cell in a spreadsheet. Change A1, and the sum in A3 is right again at once. A signal is such a cell, and `computed` is a cell with a formula.
## Read, set, update
```ng A signal and a formula
@Component({
  selector: 'app-root',
  template: `
    <button (click)="qty.update(n => n + 1)">One more</button>
    <button (click)="qty.set(1)">Reset</button>
    <p>{{ qty() }} × ₹120 = ₹{{ total() }}</p>
  `,
})
export class App {
  qty = signal(1);
  total = computed(() => this.qty() * 120);
}
```
- `qty()` **reads** the value. A signal is a function, so you need the round brackets.
- `qty.set(5)` writes a value. `qty.update(n => n + 1)` makes a new one from the old one.
- `computed` can't be set. It follows from other signals.
The clever part: while a `computed` or a template runs, Angular notes which signals were read. So it knows exactly who needs to hear about a change. You never list the dependencies yourself.
## Lazy, and remembered
A `computed` runs only when somebody asks for its value, and only if something it read has changed. Otherwise it gives the saved result.
@demo graph
```ng Count how often the formula really runs
@Component({ selector: 'app-root', template: `<p>Look at the messages below.</p>` })
export class App {
  price = signal(100);
  total = computed(() => { console.log('calculating'); return this.price() * 2; });

  constructor() {
    console.log('nothing asked yet');
    this.total(); this.total(); this.total();
    this.price.set(150);
    this.price.set(200);
    console.log('total is', this.total());
  }
}
```
It calculated twice: once for the first three questions, once after the price changed. The value 150 was never used, because nobody asked in between.
## Change the object, or make a new one?
A signal says “I changed” when it gets a **different** value. For arrays and objects, “different” means another object, not another content.
```ng Only one of these buttons works
@Component({
  selector: 'app-root',
  template: `
    <button (click)="wrong()">push</button>
    <button (click)="right()">new array</button>
    <p>{{ list() }}</p>
  `,
})
export class App {
  items = signal(['tea']);
  list = computed(() => this.items().join(', '));
  wrong() { this.items().push('sugar'); }
  right() { this.items.update(list => [...list, 'milk']); }
}
```
Press **push** first: nothing happens. Press **new array**, and both show up. The sugar was in the array all the time, but nobody told `list` to calculate again.
! Without the `computed`, `push` would seem to work here: the click makes Angular redraw this one template, and it finds the sugar by luck. A `computed`, a child component or an `effect` would miss it. Bugs like that are hard to find.
> Never change what is inside a signal. Make a copy with the change: `[...list, x]`, `list.filter(…)`, `list.map(…)`, `{ ...user, name }`.
## Effects: for the world outside
`effect` runs a function when the signals inside it change. Use it to reach something Angular doesn't manage: browser storage, a chart library, logging.
```ng Write to the log when the theme changes
@Component({
  selector: 'app-root',
  template: `<button (click)="dark.set(!dark())">Theme: {{ dark() ? 'dark' : 'light' }}</button>`,
})
export class App {
  dark = signal(false);
  constructor() {
    effect(() => console.log('saving theme:', this.dark() ? 'dark' : 'light'));
  }
}
```
It runs once at the start, and then after changes. If a signal changes three times in a row, the effect runs once, with the last value.
! Don't use an effect to copy one signal into another. That is what `computed` is for. Effects that set signals are hard to follow and can go round in circles.
`untracked(() => this.user())` reads a signal without following it. `effect(onCleanup => …)` lets you tidy up before the next run, for example clear a timer.
## linkedSignal: a formula you can overrule
Sometimes a value follows from another one, but the user may change it. A shop chooses the first size for every product. The user can pick another. With a new product, the choice starts again.
```ng The choice resets when the product changes
@Component({
  selector: 'app-root',
  template: `
    <button (click)="sizes.set(['S', 'M', 'L'])">Shirt</button>
    <button (click)="sizes.set(['40', '41', '42'])">Shoes</button>
    @for (s of sizes(); track s) {
      <button [class.on]="s === size()" (click)="size.set(s)">{{ s }}</button>
    }
    <p>Chosen: {{ size() }}</p>
  `,
})
export class App {
  sizes = signal(['S', 'M', 'L']);
  size = linkedSignal(() => this.sizes()[0]);
}
```
| Question | Tool |
|---|---|
| A value that changes on its own | `signal` |
| It always follows from other signals | `computed` |
| It follows, but the user may change it | `linkedSignal` |
| Something outside Angular must happen | `effect` |
| It has to be loaded | `resource`, `httpResource` |
~ “State that can be calculated should be calculated. I use `signal` for the source, `computed` for everything that follows, and `effect` only for the outside world.”
```task s1 | A cart. Show `Items: 3` and `Total: ₹490` with two `computed` signals. The button adds one more of the first product. Don't change the old array.
hint: reduce over the lines. For the button: update with map, and copy the first line with a new qty.
test: eq(texts('p'), ['Items: 3', 'Total: ₹490'], 'At the start')
test: await click('One more tea', 2); eq(texts('p'), ['Items: 5', 'Total: ₹730'], 'After pressing twice')
test: uses(/computed\s*(<[^>]*>)?\(/, 'Use computed for the two numbers.'); not(/\.push\(|\.qty\s*(\+\+|\+=|=[^=>])/, 'Make a new array and a new object instead of changing the old ones.')
start:
@Component({
  selector: 'app-root',
  template: `
    <button>One more tea</button>
    <p>Items: 3</p>
    <p>Total: ₹490</p>
  `,
})
export class App {
  lines = signal([
    { name: 'Masala Tea', price: 120, qty: 2 },
    { name: 'Filter Coffee', price: 250, qty: 1 },
  ]);
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <button (click)="more()">One more tea</button>
    <p>Items: {{ items() }}</p>
    <p>Total: ₹{{ total() }}</p>
  `,
})
export class App {
  lines = signal([
    { name: 'Masala Tea', price: 120, qty: 2 },
    { name: 'Filter Coffee', price: 250, qty: 1 },
  ]);
  items = computed(() => this.lines().reduce((n, l) => n + l.qty, 0));
  total = computed(() => this.lines().reduce((n, l) => n + l.qty * l.price, 0));

  more() {
    this.lines.update(ls => ls.map((l, i) => i === 0 ? { ...l, qty: l.qty + 1 } : l));
  }
}
```
```task s2 | The number under the list stays wrong when you press Remove. Repair `remove` without changing the template.
hint: splice changes the old array. Which method gives a new one?
test: await click('Remove Bilal'); eq(texts('li span'), ['Asha', 'Chitra'], 'After removing Bilal'); eq(text('p'), '2 people', 'The line under the list'); await click('Remove Asha'); eq(texts('li span'), ['Chitra'], 'After removing Asha too')
start:
@Component({
  selector: 'app-root',
  template: `
    @for (n of names(); track n) {
      <li><span>{{ n }}</span> <button (click)="remove(n)" [attr.aria-label]="'Remove ' + n">×</button></li>
    }
    <p>{{ count() }} people</p>
  `,
})
export class App {
  names = signal(['Asha', 'Bilal', 'Chitra']);
  count = computed(() => this.names().length);

  remove(name: string) {
    this.names().splice(this.names().indexOf(name), 1);
  }
}
sol:
@Component({
  selector: 'app-root',
  template: `
    @for (n of names(); track n) {
      <li><span>{{ n }}</span> <button (click)="remove(n)" [attr.aria-label]="'Remove ' + n">×</button></li>
    }
    <p>{{ count() }} people</p>
  `,
})
export class App {
  names = signal(['Asha', 'Bilal', 'Chitra']);
  count = computed(() => this.names().length);

  remove(name: string) {
    this.names.update(list => list.filter(n => n !== name));
  }
}
```
```task s3 | Changing the country must choose its first city again. But the user may pick another city, and that choice stays until the country changes.
hint: A signal that follows from another one, but can be set.
test: eq(text('p'), 'Pune', 'At the start'); await click('Delhi'); eq(text('p'), 'Delhi', 'After choosing Delhi')
test: await click('Japan'); eq(text('p'), 'Tokyo', 'After switching to Japan'); await click('Osaka'); eq(text('p'), 'Osaka', 'After choosing Osaka'); await click('India'); eq(text('p'), 'Pune', 'Back in India')
start:
@Component({
  selector: 'app-root',
  template: `
    @for (c of ['India', 'Japan']; track c) { <button (click)="country.set(c)">{{ c }}</button> }
    <br>
    @for (c of cities(); track c) { <button (click)="city.set(c)">{{ c }}</button> }
    <p>{{ city() }}</p>
  `,
})
export class App {
  country = signal('India');
  cities = computed(() => this.country() === 'India' ? ['Pune', 'Delhi'] : ['Tokyo', 'Osaka']);
  city = signal('Pune');
}
sol:
@Component({
  selector: 'app-root',
  template: `
    @for (c of ['India', 'Japan']; track c) { <button (click)="country.set(c)">{{ c }}</button> }
    <br>
    @for (c of cities(); track c) { <button (click)="city.set(c)">{{ c }}</button> }
    <p>{{ city() }}</p>
  `,
})
export class App {
  country = signal('India');
  cities = computed(() => this.country() === 'India' ? ['Pune', 'Delhi'] : ['Tokyo', 'Osaka']);
  city = linkedSignal(() => this.cities()[0]);
}
```
```quiz A computed reads two signals, but one of them only inside an if that is false right now. The one inside the if changes. What happens?
* Nothing | Angular follows only what was really read in the last run.
- It calculates again | It didn't read that signal in its last run, so it isn't connected to it.
- An error | Conditional reads are allowed.
```
?* What is a signal?
A value with a notice board. You read it by calling it, and Angular remembers who read it. When it changes, exactly those readers are updated.
?* What is the difference between `computed` and `effect`?
`computed` returns a value, is lazy and must have no side effects. `effect` returns nothing and runs by itself, for things outside Angular such as storage or a chart.
?* Signals or RxJS?
Signals hold a value that exists **now**, which suits state on the screen. Observables describe values **over time**, which suits typing, sockets and cancelling. `toSignal` and `toObservable` connect the two.
? Why doesn't a `computed` change after `items().push(x)`?
The signal still holds the same array, so it doesn't report a change. Use `update` and return a new array.
? When does a `computed` run?
When someone reads it for the first time, and later only if a signal it read has changed. The result is saved in between.
? What is `linkedSignal` for?
Writable state that follows from another signal, such as a selection that resets when the list changes.
? What does `untracked` do?
It reads a signal inside a `computed` or `effect` without making it a dependency.
?+ What does “glitch-free” mean?
You never see a half-updated state. If A changes and both B and C follow from it, a reader of B and C gets both new values, never one old and one new.
?+ Can you decide yourself what counts as a change?
Yes, with the option `equal`: `signal(x, { equal: (a, b) => a.id === b.id })`. By default it is `Object.is`.
?+ Where may you call `effect`?
In an injection context: a constructor or a field of a component, directive or service. Elsewhere you have to pass an `injector`. It stops by itself when its owner is destroyed.

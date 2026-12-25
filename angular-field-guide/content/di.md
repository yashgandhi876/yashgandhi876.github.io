= In a restaurant you don't build a stove at your table. You say “tea, please”, and the kitchen brings it. You don't care which pot was used. **Dependency injection** is that kitchen: your class says what it needs, and Angular brings it.
## A service
Logic that isn't about one piece of the screen belongs in a **service**: the cart, the logged-in user, the calls to a server. A service is a normal class with `@Service()` on it. Components ask for it with `inject`.
```ng Two components, one cart
@Service()
export class Cart {
  items = signal<string[]>([]);
  add(name: string) { this.items.update(l => [...l, name]); }
}

@Component({ selector: 'app-badge', template: `<b>Cart: {{ cart.items().length }}</b>` })
export class Badge { cart = inject(Cart); }

@Component({
  selector: 'app-root',
  imports: [Badge],
  template: `
    <app-badge />
    @for (p of ['Tea', 'Coffee']; track p) { <button (click)="cart.add(p)">Add {{ p }}</button> }
    <p>{{ cart.items().join(', ') || 'Empty' }}</p>
  `,
})
export class App { cart = inject(Cart); }
```
Both components got the **same** object. Nobody wrote `new Cart()`. Angular made it once, at the moment when the first one asked.
`@Service()` is new in Angular 22. In all code before that, and still correct today, you see `@Injectable({ providedIn: 'root' })`. Both mean: one object for the whole app.
## Why not just `new Cart()`?
- **Sharing.** With `new`, each component would have its own cart.
- **Testing.** A test can say “give them a fake one”, and the component doesn't notice.
- **Chains.** The cart needs an HTTP client, which needs settings. With `new`, you would build all of that by hand, everywhere.
Your class doesn't create its helpers and doesn't know where they come from. This idea is called **inversion of control**.
## Who has it? The search goes up
An **injector** is a cupboard with objects. There is one for the whole app. A component can have its own, if you write `providers` in it. When a class asks, Angular looks in the nearest cupboard first, then in the parent's, and so on, up to the app.
@demo injector
```ng Each counter with its own service
@Injectable()
export class Counter { n = signal(0); }

@Component({
  selector: 'app-count',
  providers: [Counter],
  template: `<button (click)="c.n.set(c.n() + 1)">{{ c.n() }}</button>`,
})
export class Count { c = inject(Counter); }

@Component({ selector: 'app-root', imports: [Count], template: `<app-count /> <app-count />` })
export class App {}
```
Each `Count` has its own `Counter`, because `providers` makes a new cupboard for each component. It lives and dies with that component. Move `providers: [Counter]` from `Count` to `App`, and both buttons share one number. Try it with **Edit**.
! “My service has lost its data!” Often there are two objects: somewhere a component lists a service in `providers` that was meant to be shared.
## Four ways to provide something
| Written as | Means |
|---|---|
| `Cart` | make an object of this class |
| `{ provide: Cart, useClass: FakeCart }` | when somebody asks for `Cart`, give a `FakeCart` |
| `{ provide: API_URL, useValue: '/api' }` | give exactly this value |
| `{ provide: Cart, useFactory: () => … }` | call this function to make it |
| `{ provide: Old, useExisting: New }` | two names for the same object |
A class can be its own name. A text or a settings object can't, so you make a name for it with an `InjectionToken`:
```ng A setting that can be replaced
export const GREETING = new InjectionToken<string>('greeting', { factory: () => 'Hello' });

@Component({ selector: 'app-hi', template: `<p>{{ text }}</p>` })
export class Hi { text = inject(GREETING); }

@Component({
  selector: 'app-hindi',
  imports: [Hi],
  providers: [{ provide: GREETING, useValue: 'Namaste' }],
  template: `<app-hi />`,
})
export class Hindi {}

@Component({ selector: 'app-root', imports: [Hi, Hindi], template: `<app-hi /><app-hindi />` })
export class App {}
```
## Where inject works
`inject()` works while Angular is creating something: in fields and the constructor of a component, directive, pipe or service, in factories, and in guards and interceptors. This is the **injection context**. In a click handler it is too late:
```ng! Too late to ask
@Service()
export class Cart {}

@Component({ selector: 'app-root', template: `<p>…</p>` })
export class App {
  constructor() { Promise.resolve().then(() => inject(Cart)); }
}
```
Ask early, keep it in a field, use it later. The constructor form `constructor(private cart: Cart) {}` is older and does the same.
~ “Angular creates and shares my objects. I ask with `inject`, and Angular searches from the component up to the root. That gives me shared state, and I can swap a real service for a fake one in tests.”
```task i1 | Move the likes into a service, so that both components show and change the same number.
hint: A class with @Service() and a signal. Both components inject it.
test: eq(texts('b'), ['0', '0'], 'At the start'); await click('Like', 2); eq(texts('b'), ['2', '2'], 'After two likes'); uses(/inject\s*\(/, 'Get the service with inject().')
start:
@Component({ selector: 'app-top', template: `Likes: <b>{{ likes() }}</b>` })
export class Top { likes = signal(0); }

@Component({
  selector: 'app-root',
  imports: [Top],
  template: `<app-top /><p><b>{{ likes() }}</b> <button (click)="likes.set(likes() + 1)">Like</button></p>`,
})
export class App { likes = signal(0); }
sol:
@Service()
export class Likes { count = signal(0); }

@Component({ selector: 'app-top', template: `Likes: <b>{{ likes() }}</b>` })
export class Top { likes = inject(Likes).count; }

@Component({
  selector: 'app-root',
  imports: [Top],
  template: `<app-top /><p><b>{{ likes() }}</b> <button (click)="likes.set(likes() + 1)">Like</button></p>`,
})
export class App { likes = inject(Likes).count; }
```
```task i2 | The shop should use `CardPayment`, without changing the class `Shop`. Do it in `appConfig`.
hint: When somebody asks for Payment, give a CardPayment.
test: await click('Pay'); eq(text('p'), 'Paid by card', 'After pressing Pay'); uses(/inject\(Payment\)/, 'Leave inject(Payment) in Shop as it is.'); uses(/provide\s*:\s*Payment/, 'Add a provider for Payment.')
start:
@Service()
export class Payment { pay() { return 'Paid in cash'; } }

@Injectable()
export class CardPayment extends Payment { override pay() { return 'Paid by card'; } }

@Component({
  selector: 'app-root',
  template: `<button (click)="text.set(payment.pay())">Pay</button><p>{{ text() }}</p>`,
})
export class Shop {
  payment = inject(Payment);
  text = signal('');
}

export const appConfig: ApplicationConfig = {
  providers: [],
};
sol:
@Service()
export class Payment { pay() { return 'Paid in cash'; } }

@Injectable()
export class CardPayment extends Payment { override pay() { return 'Paid by card'; } }

@Component({
  selector: 'app-root',
  template: `<button (click)="text.set(payment.pay())">Pay</button><p>{{ text() }}</p>`,
})
export class Shop {
  payment = inject(Payment);
  text = signal('');
}

export const appConfig: ApplicationConfig = {
  providers: [{ provide: Payment, useClass: CardPayment }],
};
```
```quiz A service is providedIn root. One component also lists it in its providers. How many objects can there be?
* Two or more | One for the app, and a new one for each instance of that component.
- Exactly one | `providers` in a component always makes a new object for that component.
- None, that is an error | It is allowed, and sometimes it is what you want.
```
?* What is dependency injection, and why does Angular use it?
A class asks for what it needs and doesn't create it. Angular creates, shares and cleans up. That gives shared objects, easy testing and loosely connected parts.
?* What does `providedIn: 'root'` mean?
One object for the whole app, created when first needed. If nobody uses the service, the build tool can remove it from the bundle.
?* Explain hierarchical injectors.
Injectors form a tree beside the component tree. A request goes from the component's own injector up through its parents to the root, and the first match wins.
?* You expected one instance of a service but there are two. Why?
Somebody provided it a second time: in a component's `providers`, or in the providers of a lazy route. Remove that provider if you want to share.
? When do you provide a service in a component on purpose?
When each instance needs its own state: a form wizard, one row being edited, a chart. It is destroyed together with the component.
? What is an `InjectionToken`?
A name for something that isn't a class, such as a URL or a settings object. It carries the type, and can have a default.
? `inject()` or constructor?
Both work. `inject` is the recommended style: it works in functions such as guards, has better types, and makes inheritance simpler.
?+ What does `{ optional: true }` do?
Without a provider, `inject` throws an error. With this option it returns `null`. Other options limit the search: `self`, `skipSelf`, `host`.
?+ What does `multi: true` mean?
Several providers for one token are collected in a list instead of replacing each other. Startup functions and class-based interceptors work like that.
?+ Two services need each other. What now?
That is a circular dependency, and Angular reports it. Usually a third service is missing that holds what both need.

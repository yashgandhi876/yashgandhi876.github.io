= A component is a new thing on the page. A **directive** is a skill that you give to something that is already there: “show a hint when the mouse is over me”. A **pipe** is a pair of glasses: the value stays the same, you only see it differently.
## Pipes: how a value looks
```ng One price, one date, several looks
@Component({
  selector: 'app-root',
  imports: [CurrencyPipe, DatePipe, UpperCasePipe, PercentPipe, JsonPipe],
  template: `
    <p>{{ price | currency:'INR':'symbol':'1.0-0' }}</p>
    <p>{{ day | date:'d MMMM y' }}</p>
    <p>{{ 'tea' | uppercase }}, {{ 0.18 | percent }}</p>
    <p>{{ { id: 1 } | json }}</p>
  `,
})
export class App {
  price = 1249.5;
  day = new Date(2026, 11, 25);
}
```
After the colon come settings. You can put pipes in a row: `{{ day | date | uppercase }}`. Like components, pipes must be in `imports`.
## Your own pipe
```ng How long ago?
@Pipe({ name: 'ago' })
export class AgoPipe implements PipeTransform {
  transform(minutes: number): string {
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    return `${Math.floor(minutes / 60)} h ago`;
  }
}

@Component({
  selector: 'app-root',
  imports: [AgoPipe],
  template: `@for (m of [0, 12, 150]; track m) { <li>{{ m | ago }}</li> }`,
})
export class App {}
```
## Pure and impure
A pipe is **pure** by default: it runs again only when it gets a different value. For arrays and objects, that means another object. So a pure pipe is cheap.
```ng The pipe doesn't notice a push
@Pipe({ name: 'count' })
export class CountPipe implements PipeTransform {
  transform(list: string[]) { console.log('pipe runs'); return list.length; }
}

@Component({
  selector: 'app-root',
  imports: [CountPipe],
  template: `
    <button (click)="push()">push</button> <button (click)="copy()">new array</button>
    <p>{{ list | count }} items, {{ clicks() }} clicks</p>
  `,
})
export class App {
  list = ['a'];
  clicks = signal(0);
  push() { this.list.push('b'); this.clicks.update(n => n + 1); }
  copy() { this.list = [...this.list, 'b']; this.clicks.update(n => n + 1); }
}
```
`pure: false` makes the pipe run at **every** check. That can be hundreds of times, so avoid it for filtering or sorting. The `async` pipe is a famous impure one: it has to watch for new values.
> For filtering and sorting, use a `computed`. It is remembered, easy to test, and says what it depends on.
## Attribute directives
A directive is a class like a component, but without a template. Its selector often is an attribute.
```ng A border when you move over it
@Directive({
  selector: '[appGlow]',
  host: {
    '(mouseenter)': 'on.set(true)',
    '(mouseleave)': 'on.set(false)',
    '[style.outline]': 'on() ? "3px solid " + color() : "none"',
  },
})
export class Glow {
  color = input('crimson', { alias: 'appGlow' });
  on = signal(false);
}

@Component({
  selector: 'app-root',
  imports: [Glow],
  template: `<button appGlow="orange">Move over me</button> <button appGlow="teal">And me</button>`,
})
export class App {}
```
`host` describes the element the directive sits on: listen with `( )`, set with `[ ]`. The same works in a component. In older code you find `@HostListener` and `@HostBinding` for this.
## Structural directives
Directives with a star, like `*ngIf` and `*ngFor`, add and remove elements. The star is a short form: Angular wraps the element in an `<ng-template>`, a piece of template that isn't shown until somebody asks for it.
Today `@if`, `@for` and `@switch` do this job and are built into the template language. You write your own structural directive only for special cases, such as “show this only to admins”.
```ng Only for admins
@Directive({ selector: '[appRole]' })
export class Role {
  appRole = input.required<string>();
  private view = inject(ViewContainerRef);
  private tpl = inject(TemplateRef);
  constructor() {
    effect(() => {
      this.view.clear();
      if (this.appRole() === 'admin') this.view.createEmbeddedView(this.tpl);
    });
  }
}

@Component({
  selector: 'app-root',
  imports: [Role],
  template: `
    <button (click)="role.set(role() === 'admin' ? 'guest' : 'admin')">I am: {{ role() }}</button>
    <p *appRole="role()">Delete everything</p>
  `,
})
export class App { role = signal('guest'); }
```
! Hiding a button is not security. The server must check the role too.
## Directives on directives
With `hostDirectives`, a component can bring skills with it: a menu that always has “close on Escape”. This is **composition**: small skills put together, instead of one large base class.
```task d1 | Write the pipe `short`. It cuts a text after `max` characters and adds `…`. A text that fits stays as it is. Without a number, the maximum is 10.
hint: transform(text: string, max = 10)
test: eq(texts('p'), ['Masala Tea', 'Filter Cof…', 'Fil…'], 'The three texts')
start:
@Pipe({ name: 'short' })
export class ShortPipe implements PipeTransform {
  transform(text: string) { return text; }
}

@Component({
  selector: 'app-root',
  imports: [ShortPipe],
  template: `
    <p>{{ 'Masala Tea' | short }}</p>
    <p>{{ 'Filter Coffee' | short }}</p>
    <p>{{ 'Filter Coffee' | short:3 }}</p>
  `,
})
export class App {}
sol:
@Pipe({ name: 'short' })
export class ShortPipe implements PipeTransform {
  transform(text: string, max = 10) {
    return text.length > max ? text.slice(0, max) + '…' : text;
  }
}

@Component({
  selector: 'app-root',
  imports: [ShortPipe],
  template: `
    <p>{{ 'Masala Tea' | short }}</p>
    <p>{{ 'Filter Coffee' | short }}</p>
    <p>{{ 'Filter Coffee' | short:3 }}</p>
  `,
})
export class App {}
```
```task d2 | Write the directive `appDigits`. Everything that is not a digit disappears from the field while you type.
hint: host: { '(input)': 'clean($event)' }, and set the value of $event.target.
test: await type('input', '12a3-b'); eq($('input').value, '123', 'After typing 12a3-b'); await type('input', 'abc'); eq($('input').value, '', 'After typing abc')
start:
@Directive({
  selector: '[appDigits]',
})
export class Digits {
}

@Component({
  selector: 'app-root',
  imports: [Digits],
  template: `<input appDigits aria-label="Phone number">`,
})
export class App {}
sol:
@Directive({
  selector: '[appDigits]',
  host: { '(input)': 'clean($event)' },
})
export class Digits {
  clean(event: Event) {
    const box = event.target as HTMLInputElement;
    box.value = box.value.replace(/\D/g, '');
  }
}

@Component({
  selector: 'app-root',
  imports: [Digits],
  template: `<input appDigits aria-label="Phone number">`,
})
export class App {}
```
```quiz A list is sorted by a pure pipe. You push a new item into the same array. What do you see?
* The old, sorted list | Same array, so the pipe doesn't run again.
- The new item at the right place | Only if you give the pipe a new array.
- The new item at the end | The template shows what the pipe returned last time.
```
?* What is a directive, and which kinds are there?
A class that adds behaviour to elements. Components are directives with a template. Attribute directives change how an element looks or acts. Structural directives add and remove elements.
?* What is the difference between a pure and an impure pipe?
A pure pipe runs only when its input value is a different one. An impure pipe runs at every check. Pure is the default and the fast choice.
? Component or directive: how do you choose?
Something new with its own look is a component. A behaviour for elements that already exist, such as a tooltip or an input mask, is a directive.
? What does the star in `*ngIf` mean?
It is short for wrapping the element in an `<ng-template>` with the directive on it. The directive decides if and how often the template is shown.
? What is the difference between `ng-template`, `ng-container` and `ng-content`?
`ng-template` holds a piece that isn't shown until used. `ng-container` groups elements without adding one to the page. `ng-content` is the place for projected content.
?* Why does Angular have no filter pipe for lists?
Filtering with a pipe was either slow (impure) or surprising (pure, doesn't notice a push). Do it in the class, with a `computed`.
?+ What is the `async` pipe?
It subscribes to an observable or promise, shows the latest value, and unsubscribes when the component goes away.
?+ What is `hostDirectives` for?
It applies directives to a component's own element, so behaviour can be reused without inheritance.

= A template is a form letter. The text stays the same, and the gaps are filled with your data. Angular's templates can do a little more: they can also repeat a part, leave a part out, and call you when somebody clicks.
## Four ways to connect
Class and template talk in two directions. Data goes **out** to the page. Events come **back**.
@demo binding
| You write | Name | Direction |
|---|---|---|
| `{{ price }}` | interpolation | class to page, as text |
| `[disabled]="busy()"` | property binding | class to page, a property of the element |
| `(click)="buy()"` | event binding | page to class |
| `[(ngModel)]="name"` | two-way binding | both |
Square brackets bring something in, round brackets let something out. Both together is called “banana in a box”.
```ng All of them in one place
@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
    <input [(ngModel)]="name" aria-label="Your name">
    <button [disabled]="!name()" (click)="greet()">Greet</button>
    <p [class.on]="message()">{{ message() || 'Nobody yet' }}</p>
  `,
})
export class App {
  name = signal('Asha');
  message = signal('');

  greet() { this.message.set(`Hello, ${this.name()}!`); }
}
```
Empty the field, and the button switches itself off. Nobody wrote code for that moment. The template says “disabled when there is no name”, and that stays true.
! Without brackets you pass **text**. `disabled="false"` still disables the button, because the attribute is there. `[disabled]="false"` passes the real value `false`.
## Classes and styles
`[class.on]="isOpen()"` adds or removes one class. `[style.width.px]="size()"` sets one style with its unit. You also see `ngClass` and `ngStyle` in older code. The official advice today is to use the two bindings above.
## Choose with @if and @switch
```ng Show one thing or the other
@Component({
  selector: 'app-root',
  template: `
    <button (click)="stock.update(n => n - 1)">Sell one</button>
    @if (stock() > 2) {
      <p>In stock</p>
    } @else if (stock() > 0) {
      <p>Only {{ stock() }} left</p>
    } @else {
      <p class="bad">Sold out</p>
    }
  `,
})
export class App { stock = signal(4); }
```
`@if` really removes the element, it doesn't just hide it. When it comes back, it is a new one: its component is created again and has forgotten what it knew. If you only want to hide something and keep its state, use `[hidden]` or a class.
`@switch` chooses between several values. `@let total = price() * qty();` gives a name to a value inside the template.
## Repeat with @for
```ng A list, and what to show when it is empty
@Component({
  selector: 'app-root',
  template: `
    <button (click)="names.set([])">Clear</button>
    <ul>
      @for (n of names(); track n; let i = $index, last = $last) {
        <li>{{ i + 1 }}. {{ n }}{{ last ? ' (the last one)' : '' }}</li>
      } @empty {
        <li>Nobody is here.</li>
      }
    </ul>
  `,
})
export class App { names = signal(['Asha', 'Bilal', 'Chitra']); }
```
`track` is required. It answers one question: **how do I recognise the same item again** when the list changes? With a good key such as `track item.id`, Angular moves the existing rows. With a bad one it changes or recreates more than it has to, and things like focus or half-typed text end up in the wrong row.
@demo track
> Use a unique id: `track user.id`. `track $index` is fine only for lists that never change order. Tracking the object itself fails when a server sends the same data as new objects.
## Naming an element
`#box` gives an element a name, and you can use it in the same template: `<input #box> <button (click)="add(box.value)">Add</button>`.
## Dangerous text is made harmless
What if a user types `<img src=x onerror="steal()">` as their name? `{{ name }}` shows it as plain text. Even with `[innerHTML]`, Angular removes scripts and event handlers first. This protects against **XSS**, where an attacker's script runs in your page.
```ng Angular cleans HTML before it shows it
@Component({
  selector: 'app-root',
  template: `
    <p>{{ bio }}</p>
    <div [innerHTML]="bio"></div>
  `,
})
export class App {
  bio = 'I <b>love</b> tea <img src="x" onerror="alert(1)">';
}
```
! `bypassSecurityTrustHtml` switches this protection off. Never use it with something a user wrote.
```task t1 | Show the list of `todos`. Each one is an `<li>`. Done ones get the class `on`. Under the list, show `2 of 3 done`, calculated from the data.
hint: [class.on]="t.done" on the li. For the count, filter the list.
test: eq(texts('li'), ['Buy tea', 'Boil water', 'Drink'], 'The list')
test: eq($$('li.on').length, 2, 'Items with the class “on”'); ok(!$$('li')[2].classList.contains('on'), '“Drink” is not done, so it should not have the class.')
test: eq(text('p'), '2 of 3 done', 'The line under the list'); not(/2 of 3|2 of \{\{/, 'Calculate the numbers, so the text stays right when the data changes.')
start:
@Component({
  selector: 'app-root',
  template: `
    <ul>
    </ul>
    <p></p>
  `,
})
export class App {
  todos = signal([
    { id: 1, text: 'Buy tea', done: true },
    { id: 2, text: 'Boil water', done: true },
    { id: 3, text: 'Drink', done: false },
  ]);
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <ul>
      @for (t of todos(); track t.id) {
        <li [class.on]="t.done">{{ t.text }}</li>
      }
    </ul>
    <p>{{ done() }} of {{ todos().length }} done</p>
  `,
})
export class App {
  todos = signal([
    { id: 1, text: 'Buy tea', done: true },
    { id: 2, text: 'Boil water', done: true },
    { id: 3, text: 'Drink', done: false },
  ]);
  done = computed(() => this.todos().filter(t => t.done).length);
}
```
```task t2 | A button that shows and hides the answer. Its text is `Show` when the answer is hidden, and `Hide` when it is visible.
hint: One signal with true or false. The button turns it around.
test: ok(!$('p'), 'At first the answer should not be on the page.'); await click('Show'); eq(text('p'), 'Forty-two', 'After pressing Show')
test: await click('Hide'); ok(!$('p'), 'After pressing Hide, the answer should be gone.'); btn('Show')
start:
@Component({
  selector: 'app-root',
  template: `
    <button>Show</button>
    <p>Forty-two</p>
  `,
})
export class App {
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <button (click)="open.set(!open())">{{ open() ? 'Hide' : 'Show' }}</button>
    @if (open()) {
      <p>Forty-two</p>
    }
  `,
})
export class App {
  open = signal(false);
}
```
```task t3 | A character counter. While somebody types, show `5 of 20`. With more than 20 characters, the text gets the class `error`.
hint: (input)="text.set(box.value)" on an input that is named #box.
test: eq(text('p'), '0 of 20', 'At the start'); await type('input', 'Hello'); eq(text('p'), '5 of 20', 'After typing Hello'); ok(!$('p.error'), 'Five characters are fine: no error yet.')
test: await type('input', 'x'.repeat(20)); ok(!$('p.error'), 'Exactly 20 is still allowed.'); await type('input', 'x'.repeat(21)); eq(text('p'), '21 of 20', 'After 21 characters'); ok($('p.error'), 'With 21 characters the text needs the class “error”.')
start:
@Component({
  selector: 'app-root',
  template: `
    <input aria-label="Message">
    <p>0 of 20</p>
  `,
})
export class App {
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <input #box (input)="text.set(box.value)" aria-label="Message">
    <p [class.error]="text().length > 20">{{ text().length }} of 20</p>
  `,
})
export class App {
  text = signal('');
}
```
```quiz A component inside @if is hidden and then shown again. What does it remember?
* Nothing, it is a new component | `@if` destroys it and later creates a new one.
- Everything | That would be true with `[hidden]`, which only hides the element.
- Only its signals | The signals belong to the object, and the object is gone.
```
?* What kinds of data binding are there?
Interpolation `{{ }}`, property binding `[ ]`, event binding `( )`, and two-way binding `[( )]`. The first two go from class to page, the third comes back, the last does both.
?* Why does `@for` need `track`?
So Angular can match old and new items. With a stable id it moves existing rows and keeps focus and state. Without a good key it does extra work and can mix up rows.
? What is the difference between an attribute and a property?
Attributes are in the HTML text and set the first value. Properties belong to the element object and are live. `[value]` sets the property. For something that only exists as an attribute, use `[attr.colspan]`.
?* `@if` or `[hidden]`: what is the difference?
`@if` creates and destroys the element. `[hidden]` keeps it and only hides it. Use `@if` for heavy or secret parts, `[hidden]` when it is toggled often and should keep its state.
? What does two-way binding really mean?
`[(x)]="y"` is short for `[x]="y"` together with `(xChange)="y = $event"`. With a signal, Angular calls `set` for you.
? How does Angular protect against XSS?
It treats every value as unsafe. Text is escaped, and HTML, styles and URLs are cleaned before they get into the page. You can bypass that, so such code needs a careful review.
?+ Is it bad to call a function in a template?
Reading a signal is fine and is the normal way. An expensive function runs again on every check of that template, so put it into a `computed` or a pure pipe.
?+ What is `@let` for?
It names a value inside the template, so you don't repeat an expression. It is read-only and only exists in its part of the template.

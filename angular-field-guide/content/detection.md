= Imagine a caretaker who has to keep a big building tidy. He could walk through every room after every sound. Or each room could have a bell that rings only when it needs him. Angular has moved from the first way to the second.
## The question behind it
Your data changed. Which parts of the page must change now? **Change detection** is Angular's answer: it goes through the templates, compares each binding with its last value, and updates what is different.
There are two separate questions, and good answers keep them apart:
1. **When** does Angular start to check?
2. **Which components** does it check?
## When: Zone.js, or a clear signal
**The old way** is Zone.js. This library wraps everything asynchronous in the browser: clicks, timers, requests. After each of them it says “something may have changed”, and Angular checks. It works without any effort from you. But it checks far too often, adds weight, and makes error traces hard to read.
**The new way** is **zoneless**. Angular starts only when it is told:
- a signal that a template reads was changed,
- an event listener from a template ran,
- an input was set from outside, or `markForCheck()` was called, which the `async` pipe does for you.
New projects are zoneless since Angular 21. The practice boxes in this guide are too. Look what that means:
```ng A plain field and a signal, both changed by a timer
@Component({
  selector: 'app-root',
  template: `<p>Plain: {{ plain }}</p><p>Signal: {{ sig() }}</p>`,
})
export class App {
  plain = 0;
  sig = signal(0);
  constructor() {
    setTimeout(() => { this.plain = 1; console.log('plain changed'); }, 300);
    setTimeout(() => { this.sig.set(1); console.log('signal changed'); }, 1500);
  }
}
```
After 0.3 seconds nothing moves: nobody told Angular. When the signal changes, Angular checks the component, and the plain field becomes right by accident. With Zone.js and the older strategy, both would show at once.
## Which: the strategies
| Strategy | Angular checks this component |
|---|---|
| `Eager` (called `Default` before) | in every round |
| `OnPush` | only if it is marked: an input got a new value, an event happened in it, a signal in its template changed, or `markForCheck()` |
Since Angular 22, **OnPush is the default**. Before, you had to write it yourself. When an older app is updated, the update writes `Eager` into the components that had no strategy, so they behave as before.
@demo zone
Three steps in that demo are worth remembering:
- With `Eager`, a click anywhere checks **all** components.
- With `OnPush`, only the clicked component and its parents up to the root. Side branches are skipped.
- With a **signal**, Angular goes straight to the component whose template read it. Parents are only passed through, not checked.
## The OnPush trap
```ng Same object, so nobody notices
@Component({ selector: 'app-user', template: `<p>{{ user().name }}</p>` })
export class User { user = input.required<{ name: string }>(); }

@Component({
  selector: 'app-root',
  imports: [User],
  template: `
    <button (click)="user.name = 'Bilal'">Change the object</button>
    <button (click)="user = { name: 'Chitra' }">New object</button>
    <app-user [user]="user" />
  `,
})
export class App { user = { name: 'Asha' }; }
```
The first button changes something **inside** the object. The input still holds the same object, so the child is skipped. The second gives a new object, and the child is checked. That is why everybody says: with OnPush, never change objects, make new ones.
## ExpressionChangedAfterItHasBeenChecked
In development Angular checks everything a second time. If a value is suddenly different, it stops with this famous error. It means: **you changed data while Angular was drawing it.**
```ng! A template must not change what it shows
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<p>{{ next() }}</p>`,
})
export class App {
  n = 0;
  next() { return ++this.n; }
}
```
Typical causes: a getter that gives something new every time, a child that changes the parent's data in `ngAfterViewInit`. Don't hide it with `setTimeout`. Ask who owns the value and use a `computed`.
## What about effects and drawing?
When you set three signals in one click, Angular doesn't draw three times. It collects the changes and draws once, shortly afterwards. So right after `count.set(5)` the page still shows the old number. If you need the finished page, use `afterNextRender`.
~ “Two questions: when and where. Zone.js guesses when, zoneless apps are told. OnPush skips components that have no reason to change, and a signal leads Angular directly to the right component. So I use signals and never change objects in place.”
```task e1 | The clock ticks, but the page stands still. Repair it. The app is zoneless.
hint: Tell Angular that the value changed.
test: await sleep(500); ok(+text('b') >= 3, `After half a second the page should show 3 or more, it shows ${text('b')}.`)
start:
@Component({ selector: 'app-root', template: `<b>{{ ticks }}</b>` })
export class App {
  ticks = 0;
  constructor() {
    setInterval(() => { this.ticks++; }, 100);
  }
}
sol:
@Component({ selector: 'app-root', template: `<b>{{ ticks() }}</b>` })
export class App {
  ticks = signal(0);
  constructor() {
    setInterval(() => { this.ticks.update(n => n + 1); }, 100);
  }
}
```
```task e2 | The button gives everybody one year more, but the cards don't change. Repair `birthday`.
hint: The cards get the same objects as before. Make new ones.
test: await click('Birthday'); eq(texts('app-card'), ['Asha 31', 'Bilal 26'], 'After one birthday'); await click('Birthday'); eq(texts('app-card'), ['Asha 32', 'Bilal 27'], 'After two')
start:
interface Person { name: string; age: number }

@Component({ selector: 'app-card', template: `{{ p().name }} {{ p().age }}` })
export class Card { p = input.required<Person>(); }

@Component({
  selector: 'app-root',
  imports: [Card],
  template: `<button (click)="birthday()">Birthday</button>
    @for (p of people(); track p.name) { <app-card class="card" style="display:block" [p]="p" /> }`,
})
export class App {
  people = signal<Person[]>([{ name: 'Asha', age: 30 }, { name: 'Bilal', age: 25 }]);
  birthday() {
    this.people().forEach(p => p.age++);
  }
}
sol:
interface Person { name: string; age: number }

@Component({ selector: 'app-card', template: `{{ p().name }} {{ p().age }}` })
export class Card { p = input.required<Person>(); }

@Component({
  selector: 'app-root',
  imports: [Card],
  template: `<button (click)="birthday()">Birthday</button>
    @for (p of people(); track p.name) { <app-card class="card" style="display:block" [p]="p" /> }`,
})
export class App {
  people = signal<Person[]>([{ name: 'Asha', age: 30 }, { name: 'Bilal', age: 25 }]);
  birthday() {
    this.people.update(list => list.map(p => ({ ...p, age: p.age + 1 })));
  }
}
```
```quiz An OnPush component shows a signal from a service. Another component changes that signal. What happens?
* It is updated | Its template read the signal, so Angular knows that it has to be checked.
- Nothing, because no input changed | That was the problem before signals. A signal marks its readers.
- Everything is checked | Only the components whose templates read the signal.
```
?* How does change detection work?
Angular goes through the component tree, compares the values in the templates with the last ones and updates the page where they differ. A trigger starts it: a signal, an event, or in older apps Zone.js.
?* What does `OnPush` do?
Angular skips the component unless an input got a new value, an event happened in it, a signal in its template changed, or it was marked. Since version 22 it is the default.
?* What is Zone.js, and why did Angular move away from it?
It wraps the browser's asynchronous functions to tell Angular that something may have changed. It checks too often, costs size and start time, and makes errors harder to read. Signals say precisely what changed.
?* What does zoneless mean?
Angular runs without Zone.js. It checks when a signal in a template changes, a template event runs or `markForCheck` is called. It is the default for new apps since version 21.
?* What is ExpressionChangedAfterItHasBeenCheckedError?
In development, Angular checks twice. If a value changed in between, something changes data during the drawing. Move the change to an earlier moment or calculate the value with `computed`.
? What is the difference between `markForCheck` and `detectChanges`?
`markForCheck` marks the component and its parents, and Angular checks them in the next round. `detectChanges` checks the component and its children right now.
? Why doesn't my OnPush component show a change in an object?
You changed a field inside the same object. OnPush compares the object, not its content. Create a new one.
? What happens in the `async` pipe with OnPush?
For every new value, it calls `markForCheck`. That is why it works with OnPush without extra code.
?+ How would you move a big Zone.js app to zoneless?
Step by step: components to OnPush first, state into signals, then look for code that relies on timers changing plain fields or on `NgZone.onStable`. When all of that works, remove Zone.js.
?+ Do signals update single DOM nodes?
Angular checks the templates that read the signal and changes only the bindings that differ. So the smallest unit it goes back to is the template, not the whole page.

= A parent gives a child a lunch box in the morning. That is an **input**. When something happens at school, the child calls home. That is an **output**. The child never walks into the kitchen and changes things there.
## Data down, events up
```ng A counter that reports to its parent
@Component({
  selector: 'app-line',
  template: `
    <div class="card">{{ name() }}, ₹{{ price() }}
      <button (click)="bought.emit(price())">Buy</button>
    </div>
  `,
})
export class Line {
  name = input.required<string>();
  price = input(0);
  bought = output<number>();
}

@Component({
  selector: 'app-root',
  imports: [Line],
  template: `
    <app-line name="Masala Tea" [price]="120" (bought)="add($event)" />
    <app-line name="Filter Coffee" [price]="250" (bought)="add($event)" />
    <p>Total: ₹{{ total() }}</p>
  `,
})
export class App {
  total = signal(0);
  add(price: number) { this.total.update(t => t + price); }
}
```
- `input(0)` has a start value. `input.required<string>()` must be given, or the build fails.
- An input is a signal that the child can only read. So a `computed` can use it.
- `output()` sends something up with `emit`. The parent receives it as `$event`.
`Line` doesn't know what happens with the money. So you can use it in a cart, in a wish list or in a test. This is **one-way data flow**, and it answers the question “who changed this?”: always the owner.
@demo talk
## model: both ways
For small parts like a switch, a slider or a date picker, the parent and the child want to share one value. `model()` is an input that the child may also write.
```ng A switch with two-way binding
@Component({
  selector: 'app-switch',
  template: `<button (click)="on.set(!on())">{{ on() ? 'On' : 'Off' }}</button>`,
})
export class Switch { on = model(false); }

@Component({
  selector: 'app-root',
  imports: [Switch],
  template: `Light: <app-switch [(on)]="light" /> <p>The room is {{ light() ? 'bright' : 'dark' }}.</p>`,
})
export class App { light = signal(false); }
```
## Content: a box you can fill
A card, a dialog or a tab doesn't know what will be inside. `<ng-content />` marks the place. The parent writes the content between the tags. This is **content projection**.
```ng A frame with two places
@Component({
  selector: 'app-panel',
  template: `
    <div class="card">
      <ng-content select="h3" />
      <ng-content>Nothing here yet.</ng-content>
    </div>
  `,
})
export class Panel {}

@Component({
  selector: 'app-root',
  imports: [Panel],
  template: `
    <app-panel><h3>Offer</h3> Two for one, today only.</app-panel>
    <app-panel><h3>News</h3></app-panel>
  `,
})
export class App {}
```
The text between the tags of `<ng-content>` is shown when the parent gives nothing.
## Reaching an element
Sometimes you need the real element, for example to set the focus. `viewChild` finds something in your own template. `contentChild` finds something that was projected into you.
```ng Focus the field
@Component({
  selector: 'app-root',
  template: `<input #box aria-label="Search"> <button (click)="go()">Go to the field</button>`,
})
export class App {
  box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  go() { this.box().nativeElement.focus(); }
}
```
## The life of a component
Angular creates a component, shows it, checks it when data changes, and destroys it. At some of these moments it calls a method, if you have written one.
@demo life
| Hook | When | Typical use |
|---|---|---|
| `constructor` | the object is made, inputs are **not** set yet | `inject`, `effect` |
| `ngOnChanges` | before `ngOnInit`, and after each change of an input | older code; today `computed` |
| `ngOnInit` | once, inputs are ready | start loading |
| `ngAfterContentInit` | once, projected content is there | |
| `ngAfterViewInit` | once, own template is there | older code that uses `@ViewChild` |
| `ngOnDestroy` | just before it goes away | stop timers, close connections |
`afterNextRender` runs once the page has been drawn, and only in the browser. Use it to measure an element or to start a chart library.
```ng Clean up when it goes
@Component({ selector: 'app-clock', template: `<p>{{ n() }} ticks</p>` })
export class Clock {
  n = signal(0);
  constructor() {
    const timer = setInterval(() => this.n.update(n => n + 1), 500);
    inject(DestroyRef).onDestroy(() => { clearInterval(timer); console.log('timer stopped'); });
  }
}

@Component({
  selector: 'app-root',
  imports: [Clock],
  template: `<button (click)="show.set(!show())">Show or hide</button> @if (show()) { <app-clock /> }`,
})
export class App { show = signal(true); }
```
! Without the cleanup, the timer keeps running after the component is gone. Every new one adds another timer. That is a **memory leak**.
```task c1 | Build `Stars`. It gets `value`, a number from 0 to 5. It shows five buttons, filled `★` up to the value and `☆` after it. Pressing the third one tells the parent `3` through the output `rated`.
hint: Loop over [1, 2, 3, 4, 5]. A star is filled when its number is not above value().
test: eq(texts('app-stars button').join(''), '★★☆☆☆', 'With the value 2'); eq(text('p'), 'You gave 2', 'At the start')
test: await click($$('app-stars button')[3]); eq(texts('app-stars button').join(''), '★★★★☆', 'After pressing the fourth star'); eq(text('p'), 'You gave 4', 'After pressing the fourth star')
start:
@Component({
  selector: 'app-stars',
  template: `<button>★</button>`,
})
export class Stars {
}

@Component({
  selector: 'app-root',
  imports: [Stars],
  template: `
    <app-stars [value]="stars()" (rated)="stars.set($event)" />
    <p>You gave {{ stars() }}</p>
  `,
})
export class App { stars = signal(2); }
sol:
@Component({
  selector: 'app-stars',
  template: `
    @for (n of [1, 2, 3, 4, 5]; track n) {
      <button (click)="rated.emit(n)" [attr.aria-label]="n + ' stars'">{{ n <= value() ? '★' : '☆' }}</button>
    }
  `,
})
export class Stars {
  value = input.required<number>();
  rated = output<number>();
}

@Component({
  selector: 'app-root',
  imports: [Stars],
  template: `
    <app-stars [value]="stars()" (rated)="stars.set($event)" />
    <p>You gave {{ stars() }}</p>
  `,
})
export class App { stars = signal(2); }
```
```task c2 | Two steppers share one number with their parent. Make `[(value)]` work. A stepper never goes below 0.
hint: model() is an input that you can also set.
test: eq(texts('b'), ['3', '3'], 'At the start'); await click('+'); eq(texts('b'), ['4', '4'], 'After + in the first stepper'); eq(text('p'), 'Guests: 4', 'In the parent')
test: await click('−', 6); eq(text('p'), 'Guests: 0', 'After pressing − six times')
start:
@Component({
  selector: 'app-stepper',
  template: `<button (click)="step(-1)">−</button> <b>{{ value() }}</b> <button (click)="step(1)">+</button>`,
})
export class Stepper {
  value = signal(0);
  step(by: number) { }
}

@Component({
  selector: 'app-root',
  imports: [Stepper],
  template: `
    <app-stepper [(value)]="guests" /> <app-stepper [(value)]="guests" />
    <p>Guests: {{ guests() }}</p>
  `,
})
export class App { guests = signal(3); }
sol:
@Component({
  selector: 'app-stepper',
  template: `<button (click)="step(-1)">−</button> <b>{{ value() }}</b> <button (click)="step(1)">+</button>`,
})
export class Stepper {
  value = model(0);
  step(by: number) { this.value.update(v => Math.max(0, v + by)); }
}

@Component({
  selector: 'app-root',
  imports: [Stepper],
  template: `
    <app-stepper [(value)]="guests" /> <app-stepper [(value)]="guests" />
    <p>Guests: {{ guests() }}</p>
  `,
})
export class App { guests = signal(3); }
```
```quiz Where can you read a required input for the first time?
* In ngOnInit, a computed or the template | By then Angular has set the inputs.
- In the constructor | Too early: the object is made first, then the inputs are set. Reading it there is an error.
- Only in the parent | An input is made to be read by the child.
```
?* How do components share data?
Parent to child with an input, child to parent with an output. A shared value in small controls: `model`. Components that are far apart share a service.
?* What is the difference between the constructor and `ngOnInit`?
The constructor runs when the object is created, before inputs are set. `ngOnInit` runs once after that. So use the constructor for `inject` and `ngOnInit` for work that needs inputs.
?* Name the lifecycle hooks in order.
`constructor`, `ngOnChanges`, `ngOnInit`, `ngDoCheck`, `ngAfterContentInit`, `ngAfterContentChecked`, `ngAfterViewInit`, `ngAfterViewChecked`, and `ngOnDestroy` at the end.
? What is content projection?
A component leaves a gap with `<ng-content>`, and the parent fills it. With `select` you can have several gaps.
? What is the difference between `viewChild` and `contentChild`?
`viewChild` looks in the component's own template. `contentChild` looks at what the parent put between the tags.
? How do you clean up?
`ngOnDestroy`, or `inject(DestroyRef).onDestroy(…)` right where you start the thing. For observables, `takeUntilDestroyed()`. Effects and `toSignal` stop by themselves.
? Why shouldn't a child change an object it got as an input?
The parent wouldn't know who changed it, and signals wouldn't report it. Send an output, and let the owner make a new object.
?+ What does `ngOnChanges` do that a `computed` can't?
It gives you the old and the new value of an input. For everything else, a `computed` over input signals is shorter and always right.
?+ How would you pass data through five levels?
Not through five inputs. Put it in a service that these components inject, provided at the top of that part of the tree.

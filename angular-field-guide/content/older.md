= Your grandmother's recipe says “one glass of flour”. It is a good recipe, you only have to know how big the glass was. Older Angular code is like that. It works. You need the dictionary.
## The dictionary
Most companies have code from before 2023. In interviews they often ask about the old form, because that is what you will work on.
@demo era
| Older | Today | Since |
|---|---|---|
| `*ngIf`, `*ngFor`, `[ngSwitch]` | `@if`, `@for`, `@switch` | 17 |
| `@NgModule` with `declarations` | standalone components with `imports` | default since 19 |
| `@Input()`, `@Output()` with `EventEmitter` | `input()`, `output()`, `model()` | 17 |
| `@ViewChild()` | `viewChild()` | 17 |
| `constructor(private api: Api)` | `api = inject(Api)` | 14 |
| `@HostListener`, `@HostBinding` | `host: { … }` | always there |
| fields with Zone.js | signals, zoneless | zoneless default since 21 |
| `ChangeDetectionStrategy.Default` | `OnPush` is the default | 22 |
| `@Injectable({ providedIn: 'root' })` | `@Service()` | 22 |
| class guards and interceptors | functions | 15 |
| Karma | Vitest | 21 |
The right column has shown up step by step, and the left one still works in most cases. `*ngIf` and `*ngFor` are deprecated: they work, but they are going to be removed one day.
## The same component, twice
```ng Written like in 2020
@Component({
  selector: 'app-line',
  imports: [NgIf],
  template: `
    <div class="card">
      {{ name }} <b *ngIf="price > 200; else cheap">special</b>
      <ng-template #cheap>everyday</ng-template>
      <button (click)="buy()">Buy</button>
    </div>
  `,
})
export class Line {
  @Input() name = '';
  @Input() price = 0;
  @Output() bought = new EventEmitter<string>();
  buy() { this.bought.emit(this.name); }
}

@Component({
  selector: 'app-root',
  imports: [Line, NgFor],
  template: `
    <app-line *ngFor="let p of products" [name]="p.name" [price]="p.price" (bought)="last.set($event)"></app-line>
    <p>Last: {{ last() }}</p>
  `,
})
export class App {
  last = signal('nothing');
  products = [{ name: 'Tea', price: 120 }, { name: 'Coffee', price: 250 }];
}
```
You can still run it: old and new live together in one app. That is why companies can change step by step.
## NgModules
Before standalone components, every component belonged to exactly one **NgModule**, and the module said what its templates may use.
```show A module from an older project
@NgModule({
  declarations: [AppComponent, ProductComponent],   // what belongs to me
  imports: [BrowserModule, FormsModule],            // what I use
  exports: [ProductComponent],                      // what others may use
  providers: [CartService],                         // services
  bootstrap: [AppComponent],                        // where the app starts
})
export class AppModule {}
```
Typical questions about it: `BrowserModule` is only imported in the first module, `CommonModule` in all others. `forRoot()` gives a module **with** its services, once, at the top. `forChild()` gives it without them.
Why it went away: you never saw in a component where its parts come from, and moving a component meant repairing two modules.
## Bring an old app forward
`ng update` moves one major version at a time and rewrites code for you. After that there are commands that convert parts:
1. Update version by version, with green tests after each step.
2. Run the migrations: standalone, control flow (`@if`), `inject`, signal inputs.
3. Move state into signals, and components to OnPush.
4. Last: remove Zone.js.
Until version 22, a new major version came about every six months. Since then the plan is **one a year, in June**. Each gets twelve months of active support and twelve more months of security fixes.
! **AngularJS** (version 1, with `$scope`) is a different framework, and its support ended in January 2022. “Angular” without JS means version 2 and later.
```task o1 | Translate this component to today's style: `input`, `output`, `@if`, and no `NgIf`.
hint: name = input(''); closed = output<void>(); and in the template name().
test: eq(text('b'), 'Hello, Asha', 'The text'); await click('Close'); ok(!$('app-hello'), 'After Close, the box should be gone.')
test: not(/@Input|@Output|EventEmitter|\*ngIf|NgIf/, 'There are still old parts: @Input, @Output, EventEmitter or *ngIf.')
start:
@Component({
  selector: 'app-hello',
  imports: [NgIf],
  template: `<b *ngIf="name">Hello, {{ name }}</b> <button (click)="closed.emit()">Close</button>`,
})
export class Hello {
  @Input() name = '';
  @Output() closed = new EventEmitter<void>();
}

@Component({
  selector: 'app-root',
  imports: [Hello],
  template: `@if (open()) { <app-hello name="Asha" (closed)="open.set(false)" /> }`,
})
export class App { open = signal(true); }
sol:
@Component({
  selector: 'app-hello',
  template: `@if (name()) { <b>Hello, {{ name() }}</b> } <button (click)="closed.emit()">Close</button>`,
})
export class Hello {
  name = input('');
  closed = output<void>();
}

@Component({
  selector: 'app-root',
  imports: [Hello],
  template: `@if (open()) { <app-hello name="Asha" (closed)="open.set(false)" /> }`,
})
export class App { open = signal(true); }
```
```quiz You add a standalone component to declarations of an NgModule. What happens?
* An error | Standalone components go into `imports`, also in a module.
- It works, both ways are the same | Only non-standalone components may be declared.
- It is loaded twice | It doesn't get that far.
```
?* What is an NgModule?
A class that groups components, directives and pipes, and says what they may use and share. Standalone components made it unnecessary, but older projects are full of them.
?* What is the difference between `declarations`, `imports` and `exports`?
`declarations`: what belongs to this module. `imports`: other modules whose parts it uses. `exports`: what others may use when they import it.
?* What are the advantages of standalone components?
You see in the component itself what it uses. Less code, simpler lazy loading and tests, and nothing to repair in a module when you move it.
? What do `forRoot` and `forChild` mean?
`forRoot` brings a module's services and is called once at the top. `forChild` brings only the components. It prevents a second instance of the services.
? What is the difference between AngularJS and Angular?
AngularJS is the first version in JavaScript, with controllers and `$scope`. Angular, from version 2, was rewritten in TypeScript with components. AngularJS is no longer supported.
? How would you update an app from version 14 to today?
One major version at a time with `ng update`, tests after each step. Then the migrations for standalone, control flow and signals. OnPush and zoneless come last.
? What replaced `ngOnChanges` in new code?
A `computed` over input signals, or an `effect` if something outside Angular has to happen.
?+ Can old and new style be mixed?
Yes. A standalone component can be imported in a module, a component can import a module, and signal inputs work with old parents. So teams can change file by file.
?+ How do you convince a team to modernise?
With reasons they can feel: a slow start, bugs from change detection, versions without security fixes. And with a small first step instead of a stop of all work.

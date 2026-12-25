= A driving test doesn't check whether you can win a race. It checks whether you look in the mirror. The coding round is the same: a small app, and somebody who watches **how** you build it.
## How to spend the 30 minutes
1. **Ask** (3 minutes). What happens with an empty list? Must it survive a reload? Is there a server?
2. **Name the state** (2 minutes). Which signals, what is `computed`? Say it aloud.
3. **Build the smallest thing that works**, then add to it.
4. **Edge cases**: empty, too long, clicked twice, server fails.
5. **Tell what you would do next**: tests, keyboard, split into components.
~ “I keep one signal for the source and calculate the rest. Let me first make the simple case work, then we look at the edges.”
Do these tasks without looking at a solution first. Real Angular checks them by clicking and typing.
## To-do list
The most common of all. The trap: storing the filtered list as a second signal.
```task z1 | Add a text with the button `Add` (empty texts are ignored, and the field is cleared). A checkbox marks it as done. `All` and `Open` filter the list. Show `1 left` for the number of open ones.
hint: Signals: todos and filter. Computed: visible and left.
test: await type('input[type=text]', 'Buy tea'); await click('Add'); await type('input[type=text]', 'Drink'); await click('Add'); eq(texts('li'), ['Buy tea', 'Drink'], 'After adding two'); eq($('input[type=text]').value, '', 'The field after Add')
test: await type('input[type=text]', '   '); await click('Add'); eq($$('li').length, 2, 'Items after adding only spaces'); eq(text('p'), '2 left', 'The number')
test: await type($$('li input')[0], true); eq(text('p'), '1 left', 'After finishing one'); await click('Open'); eq(texts('li'), ['Drink'], 'Under Open'); await click('All'); eq(texts('li'), ['Buy tea', 'Drink'], 'Under All'); ok($$('li input')[0].checked, 'The first item should still be ticked.')
start:
interface Todo { id: number; text: string; done: boolean }

@Component({
  selector: 'app-root',
  template: `
    <input type="text" #box aria-label="New to-do">
    <button>Add</button>
    <button>All</button> <button>Open</button>
    <p>0 left</p>
  `,
})
export class App {
  todos = signal<Todo[]>([]);
}
sol:
interface Todo { id: number; text: string; done: boolean }

@Component({
  selector: 'app-root',
  template: `
    <input type="text" #box aria-label="New to-do">
    <button (click)="add(box.value); box.value = ''">Add</button>
    <button (click)="filter.set('all')">All</button> <button (click)="filter.set('open')">Open</button>
    @for (t of visible(); track t.id) {
      <li><label><input type="checkbox" [checked]="t.done" (change)="toggle(t.id)"> {{ t.text }}</label></li>
    }
    <p>{{ left() }} left</p>
  `,
})
export class App {
  todos = signal<Todo[]>([]);
  filter = signal<'all' | 'open'>('all');
  visible = computed(() => this.filter() === 'all' ? this.todos() : this.todos().filter(t => !t.done));
  left = computed(() => this.todos().filter(t => !t.done).length);
  private next = 1;

  add(text: string) {
    text = text.trim();
    if (text) this.todos.update(l => [...l, { id: this.next++, text, done: false }]);
  }
  toggle(id: number) {
    this.todos.update(l => l.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }
}
```
## Search with a server
They want to hear three words: debounce, cancel, states.
```task z2 | Search `/api/products?q=…` 300 ms after the last key. An empty field shows nothing. Show `Nothing found` if the answer is empty, and `Something went wrong` after an error. After an error, the next search must work again.
hint: debounceTime, distinctUntilChanged, switchMap. The catchError goes inside the switchMap.
test: await type('input', 'te'); await type('input', 'tea'); eq(asked.length, 0, 'Requests right after typing'); await sleep(650); eq(asked.length, 1, 'Requests after the pause'); eq(texts('li'), ['Masala Tea', 'Green Tea'], 'Results for tea')
test: await type('input', 'xyz'); await sleep(650); ok(/Nothing found/.test(text()), 'For xyz it should say “Nothing found”.'); failNext(1); await type('input', 'cup'); await sleep(650); ok(/Something went wrong/.test(text()), 'After an error it should say “Something went wrong”.')
test: await type('input', 'coffee'); await sleep(650); eq(texts('li'), ['Filter Coffee'], 'The search after an error'); await type('input', ''); await sleep(500); eq($$('li').length, 0, 'Results for an empty field'); ok(!/Nothing found|wrong/.test(text()), 'An empty field should show no message.')
start:
interface Product { id: number; name: string }

@Component({
  selector: 'app-root',
  template: `
    <input (input)="term$.next($any($event.target).value)" aria-label="Search">
  `,
})
export class App {
  private http = inject(HttpClient);
  term$ = new Subject<string>();
}
sol:
interface Product { id: number; name: string }
interface State { items: Product[]; note: string }

@Component({
  selector: 'app-root',
  template: `
    <input (input)="term$.next($any($event.target).value)" aria-label="Search">
    @for (p of state().items; track p.id) { <li>{{ p.name }}</li> }
    <p>{{ state().note }}</p>
  `,
})
export class App {
  private http = inject(HttpClient);
  term$ = new Subject<string>();
  private empty: State = { items: [], note: '' };
  state = toSignal(this.term$.pipe(
    map(t => t.trim()),
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(q => !q ? of(this.empty) : this.http.get<Product[]>('/api/products', { params: { q } }).pipe(
      map((items): State => ({ items, note: items.length ? '' : 'Nothing found' })),
      catchError(() => of<State>({ items: [], note: 'Something went wrong' })),
    )),
  ), { initialValue: this.empty });
}
```
## Tabs
A test of content projection: the tabs don't know what is in them.
```task z3 | Build `Tabs` and `Tab`. `Tabs` shows a button for each tab, the current one with the class `on`. Only the content of the current tab is on the page.
hint: contentChildren(Tab) finds the tabs. Each Tab gets a signal that says whether it is active.
test: eq(texts('button'), ['Tea', 'Coffee'], 'The buttons'); eq(texts('button.on'), ['Tea'], 'The current tab'); ok(/Green and black/.test(text()) && !/Filter and espresso/.test(text()), 'At first only the content of Tea should be visible.')
test: await click('Coffee'); eq(texts('button.on'), ['Coffee'], 'After pressing Coffee'); ok(!/Green and black/.test(text()) && /Filter and espresso/.test(text()), 'After pressing Coffee only its content should be visible.')
start:
@Component({
  selector: 'app-tab',
  template: `<ng-content />`,
})
export class Tab {
  title = input.required<string>();
}

@Component({
  selector: 'app-tabs',
  template: `<ng-content />`,
})
export class Tabs {
}

@Component({
  selector: 'app-root',
  imports: [Tabs, Tab],
  template: `
    <app-tabs>
      <app-tab title="Tea"><p>Green and black</p></app-tab>
      <app-tab title="Coffee"><p>Filter and espresso</p></app-tab>
    </app-tabs>
  `,
})
export class App {}
sol:
@Component({
  selector: 'app-tab',
  template: `@if (active()) { <ng-content /> }`,
})
export class Tab {
  title = input.required<string>();
  private tabs = inject(Tabs);
  active = computed(() => this.tabs.current() === this);
}

@Component({
  selector: 'app-tabs',
  template: `
    @for (t of all(); track t) {
      <button [class.on]="t === current()" (click)="chosen.set(t)">{{ t.title() }}</button>
    }
    <ng-content />
  `,
})
export class Tabs {
  all = contentChildren(Tab);
  chosen = signal<Tab | undefined>(undefined);
  current = computed(() => this.chosen() ?? this.all()[0]);
}

@Component({
  selector: 'app-root',
  imports: [Tabs, Tab],
  template: `
    <app-tabs>
      <app-tab title="Tea"><p>Green and black</p></app-tab>
      <app-tab title="Coffee"><p>Filter and espresso</p></app-tab>
    </app-tabs>
  `,
})
export class App {}
```
## Pages of a list
The trap is the last page, and what happens when the list gets shorter.
```task z4 | Show 3 names per page with `Page 1 of 3`. `Back` and `Next` are disabled at the ends. Typing in the field filters the names and goes to page 1.
hint: Signals: word and page. Computed: found, pages, visible. The setter for the word also sets the page.
test: eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'Page 1'); eq(text('p'), 'Page 1 of 3', 'The text'); ok(btn('Back').disabled, 'Back should be disabled on page 1.')
test: await click('Next', 2); eq(texts('li'), ['Gita'], 'Page 3'); ok(btn('Next').disabled && !btn('Back').disabled, 'On the last page only Next should be disabled.')
test: await type('input', 'il'); eq(texts('li'), ['Bilal'], 'After filtering for “il”'); eq(text('p'), 'Page 1 of 1', 'After filtering'); ok(btn('Next').disabled, 'With one page, Next should be disabled.')
start:
@Component({
  selector: 'app-root',
  template: `
    <input #box aria-label="Filter">
    <button>Back</button> <button>Next</button>
    <p>Page 1 of 3</p>
  `,
})
export class App {
  names = signal(['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farah', 'Gita']);
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <input #box (input)="word.set(box.value); page.set(1)" aria-label="Filter">
    @for (n of visible(); track n) { <li>{{ n }}</li> }
    <button [disabled]="page() === 1" (click)="page.set(page() - 1)">Back</button>
    <button [disabled]="page() === pages()" (click)="page.set(page() + 1)">Next</button>
    <p>Page {{ page() }} of {{ pages() }}</p>
  `,
})
export class App {
  names = signal(['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farah', 'Gita']);
  word = signal('');
  page = signal(1);
  size = 3;
  found = computed(() => this.names().filter(n => n.toLowerCase().includes(this.word().toLowerCase())));
  pages = computed(() => Math.max(1, Math.ceil(this.found().length / this.size)));
  visible = computed(() => this.found().slice((this.page() - 1) * this.size, this.page() * this.size));
}
```
## Stopwatch
Looks easy. They watch for two things: a second press on Start, and the cleanup.
```task z5 | `Start`, `Stop` and `Reset`, with tenths of a second in a `<b>`: `0.0`, `0.1`… Pressing Start twice must not make it run faster. Stop the timer when the component goes away.
hint: Keep the timer id. Start does nothing if there is one already.
test: eq(text('b'), '0.0', 'At the start'); await click('Start', 3); await sleep(560); await click('Stop'); const t = +text('b'); ok(t >= 0.3 && t <= 0.8, `After about 0.6 seconds and three presses on Start, it shows ${t}.`)
test: const t = text('b'); await sleep(250); eq(text('b'), t, 'After Stop, it should stand still'); await click('Reset'); eq(text('b'), '0.0', 'After Reset'); uses(/onDestroy|ngOnDestroy|takeUntilDestroyed|onCleanup/, 'Stop the timer when the component is destroyed.')
start:
@Component({
  selector: 'app-root',
  template: `
    <b>0.0</b>
    <button>Start</button> <button>Stop</button> <button>Reset</button>
  `,
})
export class App {
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <b>{{ (tenths() / 10).toFixed(1) }}</b>
    <button (click)="start()">Start</button> <button (click)="stop()">Stop</button> <button (click)="stop(); tenths.set(0)">Reset</button>
  `,
})
export class App {
  tenths = signal(0);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() { inject(DestroyRef).onDestroy(() => this.stop()); }

  start() { this.timer ??= setInterval(() => this.tenths.update(n => n + 1), 100); }
  stop() { clearInterval(this.timer); this.timer = undefined; }
}
```
A follow-up: `setInterval` is not exact, and slows down in a background tab. A precise stopwatch remembers the start time and calculates the difference with `Date.now()`.
## Select all
A small one with a famous third state.
```task z6 | The box `All` ticks and unticks every row. It is ticked when all rows are. If only some are, it is `indeterminate`. Show `2 selected`.
hint: Store the ids in a signal with a Set, and make a new Set for each change. [indeterminate] is a property.
test: const all = () => $('#all'); eq(text('p'), '0 selected', 'At the start'); await type($$('li input')[0], true); eq(text('p'), '1 selected', 'After one'); ok(all().indeterminate && !all().checked, 'With one of three, “All” should be indeterminate.')
test: await type($$('li input')[1], true); await type($$('li input')[2], true); ok($('#all').checked && !$('#all').indeterminate, 'With three of three, “All” should be ticked.'); await type('#all', false); eq(text('p'), '0 selected', 'After unticking All'); ok($$('li input').every(b => !b.checked), 'All rows should be unticked.'); await type('#all', true); eq(text('p'), '3 selected', 'After ticking All')
start:
@Component({
  selector: 'app-root',
  template: `
    <label><input type="checkbox" id="all"> All</label>
    @for (r of rows; track r.id) {
      <li><label><input type="checkbox"> {{ r.name }}</label></li>
    }
    <p>0 selected</p>
  `,
})
export class App {
  rows = [{ id: 1, name: 'Tea' }, { id: 2, name: 'Coffee' }, { id: 3, name: 'Cup' }];
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <label><input type="checkbox" id="all" [checked]="all()" [indeterminate]="some()" (change)="toggleAll()"> All</label>
    @for (r of rows; track r.id) {
      <li><label><input type="checkbox" [checked]="chosen().has(r.id)" (change)="toggle(r.id)"> {{ r.name }}</label></li>
    }
    <p>{{ chosen().size }} selected</p>
  `,
})
export class App {
  rows = [{ id: 1, name: 'Tea' }, { id: 2, name: 'Coffee' }, { id: 3, name: 'Cup' }];
  chosen = signal(new Set<number>());
  all = computed(() => this.chosen().size === this.rows.length);
  some = computed(() => this.chosen().size > 0 && !this.all());

  toggle(id: number) {
    this.chosen.update(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  }
  toggleAll() { this.chosen.set(new Set(this.all() ? [] : this.rows.map(r => r.id))); }
}
```
## More to try on your own
- **Dependent dropdowns**: country, then city. (`linkedSignal`, chapter 3)
- **Star rating** with a preview while hovering. (chapter 4)
- **Infinite scroll**: load more when the end comes into view. (`IntersectionObserver`)
- **Toast messages**: a service with a list, each disappears after three seconds.
- **Undo**: keep the old states in a list.
- **Traffic light**: a list of states and one timer.
```quiz In the to-do list, an interviewer asks: “Why don't you store the filtered list in a signal?” The best answer?
* It follows from the list and the filter, so I calculate it | Two copies would have to be kept in step after every change.
- Signals can't hold arrays | They can hold anything.
- It would be slower | Speed is not the problem. A second copy that can be wrong is.
```
?* How do you begin a machine coding round?
Ask about the rules and edge cases, name the state, build the smallest working version, then improve. Talk while you do it.
?* What do interviewers look at?
Working code first. Then: is the state small and clear, are components reasonable, are edge cases handled, can you explain your choices and react to a change.
? How would you make the to-do list survive a reload?
Read `localStorage` when the signal is created, and write it in an `effect`. Handle broken data and a full storage.
? How do you make a custom control usable with the keyboard?
Use real buttons and inputs first. Otherwise a role, `tabindex`, arrow keys, visible focus and a label. The Angular CDK and Angular Aria have ready-made behaviour.
? The list now has 50,000 items. What changes?
Filter and page on the server, or virtual scrolling. Wait for a pause in typing before you filter.
?+ What would you do with another hour?
Tests for the store and the edge cases, error and loading states, accessibility, and split the component. Name two or three things, and say which one first.
?+ You are stuck. What now?
Say what you are thinking and what you have tried. Make the problem smaller. A clear question is not a weakness, silence for ten minutes is.

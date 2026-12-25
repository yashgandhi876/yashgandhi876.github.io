= Packing for a weekend, you don't take the whole wardrobe. You take what you need tonight, and fetch the rest later. Fast apps do the same: a little now, the rest when it is needed.
## Where the time goes
A slow page has one of three problems. Find out which one before you change anything.
| Problem | You notice | What helps |
|---|---|---|
| Too much to download | a long blank start | lazy routes, `@defer`, fewer libraries |
| The page is empty until the code runs | text appears late | server-side rendering |
| Too much work after the start | typing or scrolling is jerky | OnPush, `computed`, `track`, shorter lists |
Three numbers from Google, the **Core Web Vitals**, describe how a page feels: **LCP** (how soon the biggest thing is visible), **INP** (how soon the page reacts to a press) and **CLS** (how much things jump around).
## @defer: later is good enough
A big chart far down the page doesn't have to be in the first download. Put `@defer` around it, and its code becomes a separate file that is fetched when the moment comes.
@demo defer
```ng The part arrives when you ask for it
@Component({ selector: 'app-reviews', template: `<p class="card">★★★★★ Best tea in Pune</p>` })
export class Reviews {}

@Component({
  selector: 'app-root',
  imports: [Reviews],
  template: `
    <button #open>Show reviews</button>
    @defer (on interaction(open)) {
      <app-reviews />
    } @placeholder {
      <p>12 reviews</p>
    }
  `,
})
export class App {}
```
| Block | Shows |
|---|---|
| `@placeholder` | what stands there before; give it the same height, or the page jumps |
| `@loading` | while the file is on its way |
| `@error` | if it couldn't be loaded |
Triggers: `on idle` (the default), `on viewport`, `on interaction`, `on hover`, `on immediate`, `on timer(5s)`, and `when condition`. With `prefetch on idle` the file is fetched early and shown later.
! A component is only split off if nobody else uses it outside of `@defer` in the same file. One normal use, and it is in the main bundle again.
## Server-side rendering and hydration
Normally the server sends an almost empty page, and the browser builds everything. With **server-side rendering (SSR)**, the server sends finished HTML. The person can read at once, and search engines and link previews see real content.
But the page is only a picture at first. **Hydration** brings it to life: Angular starts in the browser, finds the existing elements and connects itself to them. It doesn't throw them away and build new ones.
@demo hydrate
| Way | The HTML is made | Good for |
|---|---|---|
| CSR, in the browser | by the visitor's device | apps behind a login |
| SSR, on the server | at each visit | pages that change often and must be found |
| SSG, prerendered | once, while building | help pages, blog, landing page |
**Incremental hydration** goes further: a part marked with `@defer (hydrate on viewport)` is visible as HTML, but its code loads only when somebody scrolls there. **Event replay** remembers a click that came too early and repeats it after hydration.
! On the server there is no `window`, no `document.body` size and no `localStorage`. Code that needs them belongs in `afterNextRender`. And server and browser must produce the same HTML: a random number or the current time in a template causes a **hydration mismatch**.
## Images
`NgOptimizedImage` helps with the largest item on most pages. Use `ngSrc` instead of `src`, always with width and height so nothing jumps. Add `priority` to the one big picture at the top. All others load when they come near.
## Less work after the start
- `track` with a real id, so rows are reused.
- `computed` instead of functions that calculate in the template.
- A list of 10,000 rows: show pages, or use **virtual scrolling**, which only creates the rows that are visible.
- Very heavy calculations: a **web worker**, so the page stays responsive.
- Fetching the same data again and again: keep it in a service.
> Measure first. The browser's Performance panel and Angular DevTools show which component is checked how often. `ng build` prints the size of every file.
```task p1 | The statistics should load only after a press on `Show statistics`. Before that, the text `Numbers from this week` stands in their place.
hint: Name the button with #open, then @defer (on interaction(open)) and @placeholder.
test: ok(!$('app-stats'), 'At first the statistics should not be on the page.'); eq(text('p'), 'Numbers from this week', 'Before the press')
test: await click('Show statistics'); await sleep(100); eq(text('app-stats'), '120 cups sold', 'After the press'); uses(/@defer/, 'Use @defer.')
start:
@Component({ selector: 'app-stats', template: `<b>120 cups sold</b>` })
export class Stats {}

@Component({
  selector: 'app-root',
  imports: [Stats],
  template: `
    <button>Show statistics</button>
    <app-stats />
  `,
})
export class App {}
sol:
@Component({ selector: 'app-stats', template: `<b>120 cups sold</b>` })
export class Stats {}

@Component({
  selector: 'app-root',
  imports: [Stats],
  template: `
    <button #open>Show statistics</button>
    @defer (on interaction(open)) {
      <app-stats />
    } @placeholder {
      <p>Numbers from this week</p>
    }
  `,
})
export class App {}
```
```task p2 | `sorted()` runs again whenever you type, although the list is the same. Make sure that it only sorts when the list changes.
hint: A function in a template runs at every check. What remembers its result?
test: logs.length = 0; await type('input', 'a'); await type('input', 'ab'); await type('input', 'abc'); eq(logs.length, 0, 'Sorting while typing'); eq(texts('li'), ['Asha', 'Bilal', 'Chitra'], 'The list')
test: await click('Add'); eq(texts('li'), ['Asha', 'Bilal', 'Chitra', 'Dev'], 'After adding Dev')
start:
@Component({
  selector: 'app-root',
  template: `
    <input #box (input)="note.set(box.value)" aria-label="Note"> {{ note() }}
    <button (click)="names.update(l => [...l, 'Dev'])">Add</button>
    @for (n of sorted(); track n) { <li>{{ n }}</li> }
  `,
})
export class App {
  note = signal('');
  names = signal(['Chitra', 'Asha', 'Bilal']);

  sorted() {
    console.log('sorting');
    return [...this.names()].sort();
  }
}
sol:
@Component({
  selector: 'app-root',
  template: `
    <input #box (input)="note.set(box.value)" aria-label="Note"> {{ note() }}
    <button (click)="names.update(l => [...l, 'Dev'])">Add</button>
    @for (n of sorted(); track n) { <li>{{ n }}</li> }
  `,
})
export class App {
  note = signal('');
  names = signal(['Chitra', 'Asha', 'Bilal']);

  sorted = computed(() => {
    console.log('sorting');
    return [...this.names()].sort();
  });
}
```
```quiz A page shows its text quickly, but buttons don't react for two seconds. What is missing?
* Hydration isn't finished yet | The HTML came from the server. The code that listens to clicks is still loading.
- Server-side rendering | It is there: the text was visible quickly.
- The images are too big | They delay the picture, not the reaction of a button.
```
?* How do you make an Angular app faster?
Measure first. For the start: lazy routes, `@defer`, smaller libraries, SSR, optimised images. While running: OnPush and signals, `computed`, `track`, virtual scrolling.
?* What is `@defer`?
A block whose components are split into their own file and loaded at a trigger, such as when it scrolls into view. Placeholder, loading and error have their own blocks.
?* What is hydration?
The browser takes the HTML from the server and connects the app to the existing elements, without building them again. Then events work.
?* What is the difference between SSR and SSG?
SSR makes the HTML at each request, SSG makes it once while building. SSG is faster and cheaper, but only fits content that is the same for everyone and changes rarely.
? What causes a hydration mismatch?
Server and browser produce different HTML: a date, a random number, direct changes to the DOM, or invalid HTML that the browser repairs.
? What is tree shaking?
The build tool leaves out code that nobody imports. `providedIn: 'root'` services take part in it too.
? How do you show a list with 10,000 rows?
Page it, or use virtual scrolling: only the visible rows exist, and they are reused while scrolling.
? How do you find memory leaks?
Open and close the page several times, take heap snapshots in the browser and compare. Typical reasons are subscriptions, timers and listeners without cleanup.
?+ What would you do about a large bundle?
Look at what is in it with a bundle analyser. Then lazy routes, `@defer`, smaller replacements for heavy libraries, and a size limit (budget) in the build, so it doesn't grow back.
?+ What is the difference between lazy routes and `@defer`?
Lazy routes split by page, `@defer` splits inside a page. They work well together.

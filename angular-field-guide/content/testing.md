= Before a play opens, there is a rehearsal. A stand-in reads the part of the star who is away. In tests, a **fake** service is that stand-in, and `TestBed` is the small stage.
## What to test
Test what a user or another part of the code can **notice**: the text on the page, what happens after a click, what a function returns. Don't test how it is done inside. Then you can rebuild the inside, and the tests stay green.
| Kind | Checks | How many |
|---|---|---|
| Unit | one function, pipe or store, without a page | many, very fast |
| Component | template and class together, with fake services | many |
| End to end | the real app in a real browser (Playwright, Cypress) | few, for the most important ways: log in, pay |
New Angular projects use **Vitest**. In older ones you find Karma with Jasmine. The ideas and most of the words are the same: `describe`, `it`, `expect`.
## A store is the easiest thing to test
```show No page needed
it('adds the same product only once, with a higher quantity', () => {
  const cart = TestBed.inject(CartStore);
  cart.add(tea);
  cart.add(tea);
  expect(cart.lines().length).toBe(1);
  expect(cart.total()).toBe(240);
});
```
The pattern has three steps: **arrange** (prepare), **act** (do one thing), **assert** (compare).
## A component on a small stage
```show Click, wait, look
it('counts clicks', async () => {
  const fixture = TestBed.createComponent(Counter);
  const page: HTMLElement = fixture.nativeElement;

  page.querySelector('button')!.click();
  await fixture.whenStable();

  expect(page.textContent).toContain('1');
});
```
- `TestBed` builds a small Angular around your component.
- The **fixture** is the handle: `nativeElement` is the page, `componentInstance` the class.
- `await fixture.whenStable()` waits until Angular has drawn. Older tests call `fixture.detectChanges()` by hand.
- Set an input with `fixture.componentRef.setInput('name', 'Tea')`.
## A stand-in for the server
A test must not depend on a network. Here dependency injection pays off:
```show A fake service
TestBed.configureTestingModule({
  providers: [{ provide: ProductApi, useValue: { all: () => of([{ id: 1, name: 'Tea' }]) } }],
});
```
To test the service itself, use `provideHttpClientTesting()`. With `HttpTestingController` you say “I expect a GET to this address” and hand out the answer yourself, also an error.
## Try it: you are the test
The tasks in this guide are component tests. They click, type and compare, as in this small one. Change `* 2` to `* 3` with **Edit** and watch the test fail.
```ng A test that you can watch
export function price(cups: number) { return cups * 2; }

@Component({
  selector: 'app-root',
  template: `@for (r of results; track r.name) { <p [class.error]="!r.ok">{{ r.ok ? '✓' : '✗' }} {{ r.name }}</p> }`,
})
export class App {
  results: { name: string; ok: boolean }[] = [];
  constructor() {
    this.it('one cup costs 2', price(1) === 2);
    this.it('three cups cost 6', price(3) === 6);
    this.it('no cups cost nothing', price(0) === 0);
  }
  it(name: string, ok: boolean) { this.results.push({ name, ok }); }
}
```
## Things that wait
Never wait with a real pause. It makes tests slow and unreliable. Use **fake timers** (`vi.useFakeTimers()`, or `fakeAsync` with `tick(300)` in Zone.js projects) and move the clock yourself. For a debounce of 300 ms, move it by 299: nothing yet. One more: now.
## Find elements like a person does
Look for what a user sees: a button with the text “Pay”, a field with the label “Email”. A class name such as `.btn-3` can change tomorrow. The library Testing Library is built on this idea, and **component harnesses** give you ready-made handles for Angular Material.
! 100 % coverage only says that every line ran. It doesn't say that somebody checked the result.
```task q1 | This function has a bug that the listed cases show. Repair `initials`, so that all lines get a ✓.
hint: Empty parts come from double spaces. Take them out before you read the first letters.
test: eq($$('p').length, 4, 'Number of cases'); eq(texts('p.error'), [], 'Failing cases')
test: uses(/initials\('  asha   rao '\), 'AR'/, 'Leave the cases as they are.')
start:
export function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('');
}

@Component({
  selector: 'app-root',
  template: `@for (c of cases; track $index) { <p [class.error]="!c">{{ c ? '✓' : '✗' }} case {{ $index + 1 }}</p> }`,
})
export class App {
  same = (a: string, b: string) => a === b;
  cases = [
    this.same(initials('Asha Rao'), 'AR'),
    this.same(initials('bilal'), 'B'),
    this.same(initials('  asha   rao '), 'AR'),
    this.same(initials(''), ''),
  ];
}
sol:
export function initials(name: string) {
  return name.split(' ').filter(Boolean).map(w => w[0].toUpperCase()).join('');
}

@Component({
  selector: 'app-root',
  template: `@for (c of cases; track $index) { <p [class.error]="!c">{{ c ? '✓' : '✗' }} case {{ $index + 1 }}</p> }`,
})
export class App {
  same = (a: string, b: string) => a === b;
  cases = [
    this.same(initials('Asha Rao'), 'AR'),
    this.same(initials('bilal'), 'B'),
    this.same(initials('  asha   rao '), 'AR'),
    this.same(initials(''), ''),
  ];
}
```
```quiz A component test fails after you renamed a private method. What does that tell you?
* The test knew too much about the inside | Test what a user can notice, then renaming doesn't matter.
- The component is broken | It still does the same as before.
- You need more tests | More tests of this kind would break even more often.
```
?* What do you test in an Angular app?
Behaviour that somebody can notice. Many fast unit tests for stores, pipes and functions, component tests with fake services, and a few end-to-end tests for the most important paths.
?* What is `TestBed`?
A small Angular environment for tests. You configure providers, create components and get services from it.
?* How do you test a component that uses a service?
Provide a fake with `useValue` or `useClass`. Then the test decides what the service returns, also errors.
? What does `fixture.detectChanges()` do?
It runs change detection for the test component, so the template shows the new data. In zoneless tests, `await fixture.whenStable()` is preferred, because it behaves like the real app.
? How do you test HTTP calls?
With `provideHttpClientTesting` and `HttpTestingController`: expect a request, answer with `flush`, and call `verify` at the end to find forgotten requests.
? How do you test a debounce?
With fake timers: enter the text, move the clock by the waiting time, and check that one request was made.
? What is the difference between a stub, a mock and a spy?
A stub gives fixed answers. A mock also has expectations about how it is called. A spy records the calls of a function, often a real one.
?+ When are end-to-end tests worth it?
For the few ways that earn money or lock people out. They are slow and break more easily, so don't test every small case there.
?+ How do you test an effect?
Change the signal, let Angular finish with `TestBed.tick()` or `whenStable`, then check what the effect did, for example what is in the storage.

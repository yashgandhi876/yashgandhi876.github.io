= Think of a page as something built from bricks. A header is a brick, a product card is a brick, a cart is a brick. In Angular a brick is called a **component**. You build small ones and put them together until you have an app.
## A framework, not a library
**Angular** is a framework by Google for building web apps with TypeScript. It brings the parts most apps need: components, a router for pages, forms, a way to talk to servers, and tools to build and test.
React is a library for the screen, and you choose the rest yourself. With Angular the big choices are made. So one Angular project looks much like the next, which is why large companies like it.
This guide uses **Angular 22**. Every example runs real Angular inside this page. Press **Run**, then **Edit**, and change something.
## Your first component
A component is a class with a note on top. The note is called a **decorator**: `@Component`. It tells Angular which tag to use (`selector`) and what to show (`template`).
```ng A component with a button
@Component({
  selector: 'app-root',
  template: `
    <h2>Hello, {{ name }}</h2>
    <button (click)="add()">Clicked {{ count() }} times</button>
  `,
})
export class App {
  name = 'Asha';
  count = signal(0);

  add() {
    this.count.update(n => n + 1);
  }
}
```
Read it in three parts:
- The **class** holds the data and says what can happen: `count`, `add()`.
- The **template** is HTML with a few extra signs. `{{ }}` shows a value, `(click)` listens.
- `signal(0)` is a value that Angular watches. When it changes, the page changes. Chapter 3 is about signals.
You never write “find the button and change its text”. You describe what the page should look like for the data you have. Angular does the changing. This is called **declarative**.
> On this page the `import` lines are left out, because they are always the same: `import { Component, signal } from '@angular/core'`. In your own project your editor adds them.
## Components inside components
A component can use other components. It has to name them in `imports`. Then their tag works in the template.
```ng Two small bricks in a bigger one
@Component({ selector: 'app-header', template: `<h2>Tea shop</h2>` })
export class Header {}

@Component({ selector: 'app-product', template: `<p class="card">Masala Tea, ₹120</p>` })
export class Product {}

@Component({
  selector: 'app-root',
  imports: [Header, Product],
  template: `
    <app-header />
    <app-product />
    <app-product />
  `,
})
export class App {}
```
`<app-product />` appears twice, so Angular makes two separate objects from the class. Each has its own data. Together the components form a **tree**.
@demo tree
! Forgot to add a component to `imports`? Then its tag means nothing to Angular, and you get this:
```ng! The tag is not known
@Component({ selector: 'app-header', template: `<h2>Tea shop</h2>` })
export class Header {}

@Component({ selector: 'app-root', template: `<app-header />` })
export class App {}
```
## Styles stay at home
CSS that you write in a component only touches that component. A red `h2` here doesn't turn all other `h2` red. This is **view encapsulation**: Angular adds a small attribute to the elements and to your CSS, so the two only match each other.
```ng Only one title is red
@Component({ selector: 'app-note', template: `<h3>I am red</h3>`, styles: `h3 { color: crimson; }` })
export class Note {}

@Component({ selector: 'app-root', imports: [Note], template: `<h3>I am not</h3><app-note />` })
export class App {}
```
## From your code to the screen
1. You write TypeScript and templates.
2. The **Angular compiler** turns every template into plain JavaScript instructions: “make a button”, “update this text”. It also finds mistakes in templates.
3. The browser loads the page. `bootstrapApplication(App)` starts the first component, and the rest of the tree follows.
Doing step 2 while you build is called **AOT**, ahead of time. Doing it in the browser is **JIT**, just in time. Real apps use AOT: smaller, faster, and template mistakes are found before users see them. The practice boxes here use JIT, because you change the code in the browser.
@fig build
~ “Angular is a full framework in TypeScript. An app is a tree of components. Each one has a class for the data and a template for the screen, and Angular keeps the two in step.”
```task b1 | Make the card show the price: `Masala Tea costs ₹120`. Use the two fields of the class, don't type the values into the template.
hint: Two pairs of curly brackets, one for each field.
test: eq(text('p'), 'Masala Tea costs ₹120', 'The text')
test: uses(/\{\{\s*name\s*\}\}/, 'Show the field name with {{ name }}.'); uses(/\{\{\s*price\s*\}\}/, 'Show the field price with {{ price }}.')
start:
@Component({
  selector: 'app-root',
  template: `<p>…</p>`,
})
export class App {
  name = 'Masala Tea';
  price = 120;
}
sol:
@Component({
  selector: 'app-root',
  template: `<p>{{ name }} costs ₹{{ price }}</p>`,
})
export class App {
  name = 'Masala Tea';
  price = 120;
}
```
```task b2 | Put the footer under the title. The class `Footer` is ready, but `App` doesn't use it yet.
hint: Two steps: name it in imports, then write its tag.
test: ok($('app-footer'), 'There is no <app-footer> on the page yet.'); eq(text('footer'), 'Open from 9 to 6', 'The footer')
test: ok($('h2').compareDocumentPosition($('app-footer')) & 4, 'The footer should come after the title.')
start:
@Component({ selector: 'app-footer', template: `<footer>Open from 9 to 6</footer>` })
export class Footer {}

@Component({
  selector: 'app-root',
  template: `<h2>Tea shop</h2>`,
})
export class App {}
sol:
@Component({ selector: 'app-footer', template: `<footer>Open from 9 to 6</footer>` })
export class Footer {}

@Component({
  selector: 'app-root',
  imports: [Footer],
  template: `<h2>Tea shop</h2><app-footer />`,
})
export class App {}
```
```quiz You use <app-card /> three times. How many Card objects exist?
* Three | Each tag gets its own object with its own data.
- One, and it is shown three times | Then all three would always show the same data. A shared object is a job for a service.
- None, a template is only text | The compiler turns the template into code, and that code creates the objects.
```
?* What is Angular?
A framework by Google for building web apps with TypeScript. It includes components, routing, forms, HTTP, dependency injection, and tools to build and test.
?* What is a component?
A class with `@Component`. The class holds data and behaviour, the template says what to show. Components form a tree, and that tree is the app.
?* How is Angular different from React?
Angular is a full framework with one official way for routing, forms and HTTP, and with dependency injection. React is a library for the user interface, and you choose the rest.
Angular templates are HTML that is compiled ahead of time. React uses JSX. Angular updates exactly the parts that depend on changed data, React renders components again and compares the result.
? What is a decorator?
A function with `@` in front of a class. It attaches information that Angular uses, such as the selector and the template.
?* What is the difference between AOT and JIT?
AOT compiles templates while you build, JIT compiles them in the browser. AOT gives smaller files and a faster start, and finds template mistakes early. It is the standard.
? What is a standalone component?
A component that names what it needs in its own `imports`, without an NgModule. Since Angular 19 every component is standalone unless you say otherwise.
? What is view encapsulation?
The styles of a component only apply to its own template. By default Angular does it with extra attributes (`Emulated`). `ShadowDom` uses the browser's own feature, and `None` makes the styles global.
?+ What does `bootstrapApplication` do?
It creates the root injector with your providers, creates the first component and attaches it to its tag in `index.html`.
?+ When would you not choose Angular?
For a small, mostly static site: a lighter tool sends less JavaScript. Or when the team knows another framework well and there is no strong reason to change.

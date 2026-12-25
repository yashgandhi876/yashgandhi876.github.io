= A house with many rooms and one front door. The address on the envelope says which room. The **router** reads the address in the browser and puts the right component in place, without loading the whole page again.
## Routes, links and a place to show them
```ng A small shop with three addresses
@Component({ template: `<h3>Welcome</h3>` })
export class Home {}

@Component({ template: `<h3>Product {{ id() }}</h3>` })
export class Product { id = input.required<string>(); }

@Component({ template: `<h3>There is nothing here</h3>` })
export class NotFound {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Home },
    { path: 'product/:id', component: Product },
    { path: '**', component: NotFound },
  ], withComponentInputBinding())],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Home</a>
      <a [routerLink]="['/product', 7]" routerLinkActive="on">Product 7</a>
      <a routerLink="/hello" routerLinkActive="on">Somewhere</a>
    </nav>
    <router-outlet />
  `,
})
export class App {}
```
- `:id` is a gap in the address. With `withComponentInputBinding()`, it arrives as an input with the same name.
- `routerLink` changes the page inside the app. A normal `href` would load everything again.
- `<router-outlet />` is the place where the component appears.
- `**` fits everything, so it stands last.
The router goes through the list **from top to bottom and takes the first that fits**. Order matters.
@demo routes
## Three kinds of extra information
| Kind | Example | For |
|---|---|---|
| path parameter | `/product/7` | which thing: it is part of the address |
| query parameter | `/products?sort=price` | options: sorting, filter, page number |
| fragment | `/help#returns` | a place on the page |
Keep filters and page numbers in the address. Then Back works, a reload keeps them, and people can send each other the link.
! From `/product/7` to `/product/8`, Angular **keeps** the component and only changes the parameter. `ngOnInit` doesn't run again. With an input signal and `httpResource`, the new product loads by itself. With `route.snapshot`, you would still show number 7.
## Pages inside pages
Routes can have `children`. The parent stays, with its own `<router-outlet />`, and only the inner part changes: settings with a menu on the left, for example.
## Guards: may you go in?
A **guard** is a function that runs before the change. It answers with `true`, `false`, or with another address.
```ng Only with a ticket
@Service()
export class Session { user = signal<string | null>(null); }

export const loggedIn: CanActivateFn = () => inject(Session).user() ? true : inject(Router).parseUrl('/login');

@Component({ template: `<h3>Your orders</h3>` })
export class Orders {}

@Component({ template: `<h3>Please log in</h3><button (click)="s.user.set('Asha')">Log in</button>` })
export class Login { s = inject(Session); }

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: 'login', component: Login },
    { path: 'orders', component: Orders, canActivate: [loggedIn] },
  ])],
};

@Component({ selector: 'app-root', imports: [RouterOutlet, RouterLink], template: `<nav><a routerLink="/orders">My orders</a></nav><router-outlet />` })
export class App {}
```
| Guard | Asks |
|---|---|
| `canActivate` | may this page open? |
| `canActivateChild` | may its child pages open? |
| `canDeactivate` | may you leave? “You have unsaved changes” |
| `canMatch` | does this route count at all? If not, the router tries the next one |
A **resolver** loads data before the page opens. The user then waits on the old page. Often it is nicer to open the page at once and show “Loading…” there.
! A guard is not protection. The code is in the browser, and anybody can change it. The server has to check every request.
## Load a page only when it is needed
Without lazy loading, a visitor of the start page also downloads the admin area. With `loadComponent` or `loadChildren` that part becomes its own file. It loads at the first visit.
```show The import is a function, so it runs later
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') },
  { path: 'help', loadComponent: () => import('./help') },
];
```
`withPreloading(PreloadAllModules)` fetches the other parts quietly after the start. The first page is still fast, and later clicks are too.
```task n1 | Add the page `About` at `/about`, a link with the text `About`, and send the empty address to `/about`.
hint: A redirect is { path: '', redirectTo: 'about', pathMatch: 'full' }.
test: await sleep(50); eq(text('h3'), 'About us', 'At the start, after the redirect'); await click('Contact'); await sleep(50); eq(text('h3'), 'Write to us', 'After pressing Contact'); await click('About'); await sleep(50); eq(text('h3'), 'About us', 'After pressing About')
start:
@Component({ template: `<h3>About us</h3>` })
export class About {}

@Component({ template: `<h3>Write to us</h3>` })
export class Contact {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: 'contact', component: Contact },
  ])],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `<nav><a routerLink="/contact">Contact</a></nav><router-outlet />`,
})
export class App {}
sol:
@Component({ template: `<h3>About us</h3>` })
export class About {}

@Component({ template: `<h3>Write to us</h3>` })
export class Contact {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'about', pathMatch: 'full' },
    { path: 'about', component: About },
    { path: 'contact', component: Contact },
  ])],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `<nav><a routerLink="/about">About</a><a routerLink="/contact">Contact</a></nav><router-outlet />`,
})
export class App {}
```
```task n2 | Load the product for the address. When you go from product 1 to product 2, the name must change.
hint: The id comes in as an input. Use it inside httpResource.
test: await click('One'); await sleep(300); eq(text('h3'), 'Masala Tea', 'Product 1'); await click('Two'); await sleep(300); eq(text('h3'), 'Filter Coffee', 'Product 2')
start:
@Component({ template: `<h3>?</h3>` })
export class Product {
  id = input.required<string>();
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: 'product/:id', component: Product }], withComponentInputBinding())],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `<nav><a routerLink="/product/1">One</a><a routerLink="/product/2">Two</a></nav><router-outlet />`,
})
export class App {}
sol:
@Component({ template: `<h3>{{ product.value()?.name }}</h3>` })
export class Product {
  id = input.required<string>();
  product = httpResource<{ name: string }>(() => `/api/products/${this.id()}`);
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: 'product/:id', component: Product }], withComponentInputBinding())],
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `<nav><a routerLink="/product/1">One</a><a routerLink="/product/2">Two</a></nav><router-outlet />`,
})
export class App {}
```
```quiz The list has product/:id first and product/new second. What opens at /product/new?
* The page for :id, with the id “new” | The first match wins. Put the exact address first.
- The page for new, because it fits better | The router doesn't look for the best match, only for the first.
- The page for ** | That one is only reached if nothing before it fits.
```
?* How does lazy loading work?
The route has a function with `import()`. The build tool puts that part in its own file, and the browser fetches it at the first visit. So the start gets faster.
?* What are route guards?
Functions that run before a navigation: `canActivate`, `canActivateChild`, `canDeactivate`, `canMatch`. They return true, false, or a URL to go to. They make the app nicer to use, they are not security.
?* How do you read a route parameter?
With `withComponentInputBinding()` it arrives as an input with the same name. Or with `ActivatedRoute`: `snapshot` for one look, `paramMap` as an observable if it can change.
?* The URL goes from `/user/1` to `/user/2`, but the page stays the same. Why?
Angular reuses the component, so `ngOnInit` and the snapshot don't run again. Use the input signal or the `paramMap` observable.
? What is the difference between `canActivate` and `canMatch`?
`canMatch` decides if the route counts at all. If it says no, the router looks further, and lazy code isn't loaded. `canActivate` runs after the route was chosen.
? What is a resolver?
A function that loads data before the route opens. Good if the page makes no sense without the data. The price: the user waits without seeing the new page.
? What does `pathMatch: 'full'` do?
The whole rest of the address has to fit. An empty path is the beginning of every address, so a redirect without `full` would catch them all.
?+ A reload at `/orders` gives a 404 from the server. Why?
The server looks for a file with that name. It must send `index.html` for all addresses of the app, and then the router takes over.
?+ How do you warn about unsaved changes?
`canDeactivate` for navigation inside the app, and the browser event `beforeunload` for closing the tab.

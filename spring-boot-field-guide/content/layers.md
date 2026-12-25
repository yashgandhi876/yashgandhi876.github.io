= In a restaurant the waiter takes your order, the cook cooks, and somebody else gets things from the storeroom. The waiter doesn't cook. And the guest never sees the storeroom. A good Spring app has the same three jobs.

## Three layers

| Layer | Its job | It doesn't know |
|---|---|---|
| **Controller** | speaks HTTP: addresses, codes, JSON | tables, business rules |
| **Service** | business rules, transactions | HTTP |
| **Repository** | reads and writes data | who asks, and why |

@fig layers

Calls go in one direction, from top to bottom. A service never calls a controller.

```run Three small classes
record Item(String name, int price) {}

@Repository class ItemStore {
  private final Map<String, Item> rows = Map.of("tea", new Item("tea", 10));
  Optional<Item> find(String name) { return Optional.ofNullable(rows.get(name)); }
}
@Service class Prices {
  private final ItemStore store;
  Prices(ItemStore store) { this.store = store; }
  int withDiscount(String name, boolean member) {        // the rule lives here
    int price = store.find(name).orElseThrow().price();
    return member ? price * 90 / 100 : price;
  }
}
@RestController class PriceController {
  private final Prices prices;
  PriceController(Prices prices) { this.prices = prices; }
  @GetMapping("/price/{name}")
  int price(@PathVariable String name, @RequestParam(defaultValue = "false") boolean member) {
    return prices.withDiscount(name, member);
  }
}
=== run
GET /price/tea
GET /price/tea?member=true
```

Why the effort? The rule about the discount can be tested without a web server. It can also be used by a nightly job. And the store can change from a map to a database, and nobody notices.

! A service that only passes everything on (`return repository.findAll()`) isn't bad in itself. But if all your services look like this, check where your rules have gone. Often they hide in the controllers.

## DTOs: a separate form for the outside

A **DTO** (data transfer object) is a simple object for transport. Why not just send the entity?

```run An entity tells too much
class User {                                   // imagine this is the database entity
  public Long getId() { return 1L; }
  public String getName() { return "Asha"; }
  public String getPasswordHash() { return "$2a$10$Xk..."; }
  public int getSalary() { return 90000; }
}
record UserView(Long id, String name) {
  static UserView of(User u) { return new UserView(u.getId(), u.getName()); }
}
@RestController class C {
  @GetMapping("/bad/me") User bad() { return new User(); }
  @GetMapping("/me") UserView good() { return UserView.of(new User()); }
}
=== run
GET /bad/me
GET /me
```

Four reasons for DTOs:

1. **Secrets**: a new field in the entity isn't automatically public.
2. **Input**: if a client may send a whole `User`, it can also send `"admin": true`. This attack is called mass assignment.
3. **Freedom**: you can rename a column without breaking the app of a customer.
4. **Lazy data**: turning an entity into JSON can load half of the database, or run in circles. See [lazy loading](loading.html).

A record is perfect for it. Convert with a small method by hand, or with a tool such as MapStruct if you have many.

## Before and after the controller

Sometimes something should happen for many requests: a log line, a check, a number for tracing. There are three places for it.

```run The order of the layers
@Component class LogFilter extends OncePerRequestFilter {
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    System.out.println("filter in   " + req.getRequestURI());
    chain.doFilter(req, res);
    System.out.println("filter out  " + res.getStatus());
  }
}
@Component class Timer implements HandlerInterceptor {
  public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
    System.out.println("  interceptor before");
    return true;                                       // false would stop here
  }
  public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object h, Exception e) {
    System.out.println("  interceptor after");
  }
}
@Configuration class WebConfig implements WebMvcConfigurer {
  private final Timer timer;
  WebConfig(Timer timer) { this.timer = timer; }
  public void addInterceptors(InterceptorRegistry registry) { registry.addInterceptor(timer); }
}
@Aspect @Component class Around1 {
  @Before("within(app.Tea)") void before() { System.out.println("    aspect"); }
}
@RestController class Tea {
  @GetMapping("/tea") String tea() { System.out.println("      controller"); return "tea"; }
}
=== run
GET /tea
```

@demo onion

| | Filter | Interceptor | Aspect |
|---|---|---|---|
| Belongs to | the web server | Spring MVC | any bean |
| Sees | raw request and answer | also which method will be called | Java method, arguments, result |
| Good for | security, compression, tracing ids | login checks per area, timing | transactions, audit, retry |

```quiz You want to write into the log which **controller method** answered, for all requests. What fits best?
* An interceptor | Right. In preHandle it gets the handler, that is the method that will be called.
- A filter | A filter runs before anyone has looked for the method. It only knows the address.
- A line in each method | It works, but you will forget it in the next one.
```

## By layer or by topic?

Many projects have the packages `controller`, `service` and `repository`. With 80 classes in each, everything belongs together with everything. Better: packages by **topic**: `orders`, `customers`, `payments`, and inside of them the layers. Then most classes don't need to be `public`, and one topic can later become its own service. **Spring Modulith** can check that the topics don't reach into each other.

```task y1 | The controller does everything. Move the rule into a `@Service` named `FareService` with a method `int fare(int km)`. The controller should only pass on.
hint: The controller gets FareService through its constructor.
test: has @Service\s+class FareService | Make a @Service with the name FareService.
start:
@RestController class FareController {
  @GetMapping("/fare/{km}")
  int fare(@PathVariable int km) {
    int price = 20 + km * 3;
    return km > 100 ? price - 50 : price;
  }
}
sol:
@Service class FareService {
  int fare(int km) {
    int price = 20 + km * 3;
    return km > 100 ? price - 50 : price;
  }
}
@RestController class FareController {
  private final FareService fares;
  FareController(FareService fares) { this.fares = fares; }
  @GetMapping("/fare/{km}")
  int fare(@PathVariable int km) { return fares.fare(km); }
}
check:
void check(FareService s) { System.out.println(s.fare(10) + " " + s.fare(200)); }
=== run
GET /fare/10
```

```task y2 | `POST /users` takes the entity directly, so a client can make itself an admin. Take a record `NewUser` with only the `name`, and answer with the text `name admin?`, as now.
hint: @RequestBody NewUser in, then create the User yourself.
start:
class User {
  private String name;
  private boolean admin;
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public boolean isAdmin() { return admin; }
  public void setAdmin(boolean admin) { this.admin = admin; }
}
@RestController class Users {
  @PostMapping("/users")
  String add(@RequestBody User user) { return user.getName() + " " + user.isAdmin(); }
}
sol:
class User {
  private String name;
  private boolean admin;
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public boolean isAdmin() { return admin; }
  public void setAdmin(boolean admin) { this.admin = admin; }
}
record NewUser(String name) {}
@RestController class Users {
  @PostMapping("/users")
  String add(@RequestBody NewUser in) {
    User user = new User();
    user.setName(in.name());
    return user.getName() + " " + user.isAdmin();
  }
}
check:
=== run
POST /users {"name": "Asha"}
POST /users {"name": "Eve", "admin": true}
```

?* Why do we separate controller, service and repository?
Each has one reason to change. The controller changes with the API, the service with the business rules, the repository with the storage. Rules can be tested without web and database, and they can be used from several entrances.

?* What is a DTO, and why not return the entity?
A simple object only for transport. Entities carry secret or internal fields, tie the API to the tables, load lazy data while JSON is written, and can run in circles. With a DTO you decide what goes out and what may come in.

?* What is the difference between a filter and an interceptor?
A filter belongs to the servlet container, runs around everything, and works on the raw request. An interceptor belongs to Spring MVC, runs after the handler was found, and knows which method will be called. Security and tracing are filters. Things for certain controllers are interceptors.

? Where does the transaction begin, in the controller or the service?
In the service. A service method is one unit of work for the business. A controller should not hold a database connection while it talks to a slow client.

? May a controller use a repository directly?
For a plain read without any rule some teams allow it. As soon as there is a rule or a change, it goes through a service. The team should agree on one way.

? What is mass assignment?
A client sends more fields than expected, and the framework fills them in, for example `role: ADMIN`. Taking a narrow DTO as input prevents it.

?+ How do you keep a large app from becoming one big ball?
Packages by topic, only a few public classes as an entrance per topic, events rather than calls in all directions, and a test that checks the borders (Spring Modulith or ArchUnit). Splitting it into services comes later, if at all.

?+ Monolith or microservices?
Start with one well-divided app. Separate services pay off when teams or parts need to be released or scaled independently. The price is high: network errors, no common transactions, more operations work. The borders between topics matter in both cases.

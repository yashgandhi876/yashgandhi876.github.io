= Driving a car in the yard is easy. On the motorway you need mirrors, a fuel gauge and a warning light. A running app needs the same: something that shows how it is doing, and rules for starting and stopping.

## Actuator: the dashboard

With the starter `actuator` the app gets a few more addresses:

| Address | Tells |
|---|---|
| `/actuator/health` | am I well? |
| `/actuator/metrics` | numbers: requests, memory, connections |
| `/actuator/prometheus` | the same in the format for Prometheus |
| `/actuator/loggers` | change the log level while running |
| `/actuator/env`, `/heapdump`, `/threaddump` | inner things |

! By default only `health` can be reached from outside. Keep it like that. `env` and `heapdump` can give away passwords. Put the rest on a separate port or behind a login.

## Alive or ready?

Kubernetes asks two different questions:

- **Liveness**: are you still alive? If not, it **restarts** the app.
- **Readiness**: can you take work? If not, it sends **no requests** for the moment.

@demo probes

The classic mistake: the database is down, and the check for liveness says "sick". Kubernetes restarts all apps, again and again. That helps nobody, because the database is the problem. In the liveness check, never ask for other systems.

## Seeing what happens

Three kinds of traces, together they are called **observability**:

- **Metrics**: numbers over time. "How many errors per minute?" Good for alarms.
- **Logs**: single events with text. "What exactly happened at order 5120?"
- **Traces**: the way of one request through all services, with times. "Where do the 3 seconds go?"

In Spring, Micrometer collects metrics and traces. A **trace id** connects them: it stands in every log line and travels with calls to other services. So you find everything that belongs to one request.

Averages lie. If 95 requests take 10 ms and 5 take 4 seconds, the average looks fine: 210 ms. Look at the **percentiles**: the p99 says how it feels for the slowest of a hundred.

@demo percentile

## Logging properly

```show Good and bad
log.info("Order " + order + " saved");              // builds the text even if nobody reads it
log.info("Order {} saved", order.id());             // better
log.error("Payment for {} failed", id, exception);  // exception last: with the whole stack trace
```

- **ERROR**: somebody must do something. **WARN**: strange, but it goes on. **INFO**: important steps. **DEBUG**: for finding mistakes.
- No passwords, no tokens, no card numbers.
- An exception is logged **once**, where it is handled. Not at each floor.

## Stopping in good order

At each release the old app is stopped. What about requests that are running? **Graceful shutdown**: the app takes nothing new, finishes what is running (up to 30 seconds), and only then closes connections. In Boot it is switched on. For that to work, the container has to pass on the stop signal, see [Docker with Kubernetes](../docker-field-guide/).

## Timeouts, everywhere

The most dangerous other system isn't the one that is down, but the one that answers **slowly**. Each of your threads waits there, until none is left. And then you are down as well. So every call to the outside needs a timeout:

@demo cascade

```show Timeouts for calls to other services
spring:
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 3s
```

Together with trying again, circuit breakers and a fallback ("show the price of yesterday") an app stays usable even if a neighbour is sick.

## What a good list for going live contains

1. Secrets come from the environment, not from Git.
2. `ddl-auto` is `validate` or `none`, changes come from Flyway or Liquibase.
3. Timeouts on all outside calls, limits on pools and queues.
4. Health checks for alive and ready, graceful shutdown.
5. Metrics, logs and an alarm on what users feel: errors and slowness.
6. A tried way back to the version before.

```quiz The database is gone for two minutes. What should the checks say?
* Alive: yes. Ready: no | Right. No restart, but also no new requests. When the database is back, it goes on by itself.
- Both no | Then all apps are restarted, and they come up at the same time and storm the database.
- Both yes | Then users get errors, although another instance might still work.
```

```task h1 | A log line for each request is needed: a filter that prints the method, the address and the status **after** the answer, like `GET /tea 200`.
hint: Extend OncePerRequestFilter. First chain.doFilter(req, res), then print.
start:
@Component class AccessLog extends OncePerRequestFilter {
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    chain.doFilter(req, res);
  }
}
@RestController class C {
  @GetMapping("/tea") String tea() { return "tea"; }
  @PostMapping("/tea") @ResponseStatus(HttpStatus.CREATED) String more() { return "more"; }
}
sol:
@Component class AccessLog extends OncePerRequestFilter {
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    chain.doFilter(req, res);
    System.out.println(req.getMethod() + " " + req.getRequestURI() + " " + res.getStatus());
  }
}
@RestController class C {
  @GetMapping("/tea") String tea() { return "tea"; }
  @PostMapping("/tea") @ResponseStatus(HttpStatus.CREATED) String more() { return "more"; }
}
check:
=== run
GET /tea
POST /tea
```

```task h2 | The rate service fails now and then. Try again up to 2 times. If it still doesn't work, `price` should answer with the last known rate **80**, instead of failing.
hint: @EnableResilientMethods on a configuration, @Retryable(maxRetries = 2, delay = 5) on rate(), and try/catch in Shop.price.
start:
@Service class Rates {
  int calls = 0;
  int rate() {
    calls++;
    System.out.println("call " + calls);
    throw new IllegalStateException("down");
  }
}
@Service class Shop {
  private final Rates rates;
  Shop(Rates rates) { this.rates = rates; }
  int price() { return rates.rate(); }
}
sol:
@Configuration @EnableResilientMethods class Conf {}
@Service class Rates {
  int calls = 0;
  @Retryable(maxRetries = 2, delay = 5)
  int rate() {
    calls++;
    System.out.println("call " + calls);
    throw new IllegalStateException("down");
  }
}
@Service class Shop {
  private final Rates rates;
  Shop(Rates rates) { this.rates = rates; }
  int price() {
    try { return rates.rate(); }
    catch (RuntimeException e) { return 80; }
  }
}
check:
void check(Shop shop) { System.out.println(shop.price()); }
```

?* What is Spring Boot Actuator?
A module with ready-made addresses for operations: health, metrics, log levels, thread dumps and more. Only health is open to the web by default. The others must be opened on purpose and protected.

?* What is the difference between liveness and readiness?
Liveness: is the process broken, so that only a restart helps? Readiness: can it take requests right now? Problems with other systems belong at most in readiness, never in liveness.

?* What are metrics, logs and traces?
Metrics are numbers over time, good for alarms and trends. Logs are single events with details. Traces show one request across all services. A shared trace id connects them.

? How do you roll out a new version without a break?
Several instances, exchanged one after the other, with readiness checks and graceful shutdown. The database must work with the old and the new version at the same time. So first add a column, then use it, and remove the old one only in a later release.

? What happens if a called service becomes very slow?
Without a timeout my threads and connections wait, and in the end my app stands still too. Timeouts, limits per neighbour (bulkhead), a circuit breaker and a fallback prevent this chain reaction.

? An app needs more and more memory. What do you do?
Look at the curve after garbage collections. If it goes up, take a heap dump and see with a tool such as Eclipse MAT what holds the objects. Typical: caches without limits, static collections, `ThreadLocal`s that nobody cleans up, a huge persistence context.

?+ Why do you look at p99 and not at the average?
An average hides the slow ones. And a page with 20 calls hits the slowest one percent quite often: 1 − 0.99²⁰, so around 18 percent of pages. That is what users feel.

?+ When does a native image pay off?
For things that start often and briefly, such as functions, or if memory is expensive. It starts in fractions of a second. In return the build takes minutes, reflection must be known beforehand, and at long full load the JVM is often faster.

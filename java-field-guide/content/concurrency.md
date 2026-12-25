= Hiring a new cook for every plate is slow. Restaurants keep a team and give them orders. An **executor** is that team: you hand in tasks, and its threads do them.

```real Tasks in, futures out
try (ExecutorService pool = Executors.newFixedThreadPool(3)) {     // closes itself, Java 19
    Future<Integer> f = pool.submit(() -> 6 * 7);                 // a receipt for a later result
    System.out.println(f.get());                                  // waits until it is ready

    List<Callable<String>> jobs = List.of(() -> "tea", () -> "bun");
    for (Future<String> r : pool.invokeAll(jobs)) System.out.print(r.get() + " ");
}
===
42
tea bun 
```

## What happens to a new task?

`ThreadPoolExecutor` decides in an order that surprises people:

1. Fewer threads than `corePoolSize`? Start one.
2. Otherwise, is there space in the queue? The task waits there.
3. Queue full, and fewer than `maximumPoolSize`? Start an extra thread.
4. All full? The **rejection policy** decides; by default it throws `RejectedExecutionException`.

So with an endless queue, the maximum is never used. `newFixedThreadPool` has an endless queue: tasks can pile up until memory runs out. In production, set a limit.

@demo poolq

**How many threads?** For processor-heavy work, about one for each core. For work that mostly waits, many more, or virtual threads.

## CompletableFuture: when this is done, do that

```real Two calls at the same time, then combine
CompletableFuture<Integer> price(String item) {
    return CompletableFuture.supplyAsync(() -> item.equals("tea") ? 20 : 30);
}

void main() throws Exception {
    int total = price("tea")
            .thenCombine(price("bun"), Integer::sum)        // wait for both
            .thenApply(sum -> sum + 5)                      // delivery
            .orTimeout(2, TimeUnit.SECONDS)
            .join();
    System.out.println(total);

    String safe = CompletableFuture.<String>supplyAsync(() -> { throw new IllegalStateException("down"); })
            .exceptionally(e -> "from cache")
            .join();
    System.out.println(safe);
}
===
55
from cache
```

| Method | Use it to |
|---|---|
| `thenApply` | change the result, like `map` |
| `thenCompose` | start another async call, like `flatMap` |
| `thenCombine` | join two results |
| `allOf` | wait for many |
| `exceptionally`, `handle` | recover from a failure |

Without your own executor, `supplyAsync` uses the common pool that everyone shares. For slow calls, give it one: `supplyAsync(task, pool)`.

## Virtual threads, Java 21

A normal (**platform**) thread is a real thread of the operating system and reserves a lot of memory, often around 1 MB for its stack. A few thousand is a lot. A **virtual** thread is a small Java object. You can have a million.

The trick: when a virtual thread waits for a database or a website, it steps off its real thread, and that thread helps someone else. Compare:

@demo virtual

```real Ten thousand waiting tasks
import java.time.*;

void main() throws Exception {
    Instant start = Instant.now();
    try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
        for (int i = 0; i < 10_000; i++) pool.submit(() -> { Thread.sleep(200); return 1; });
    }                                                       // waits for all of them
    long ms = Duration.between(start, Instant.now()).toMillis();
    System.out.println(ms < 10_000 ? "done in a few seconds at most" : "slow");
}
===
done in a few seconds at most
```

With 100 platform threads, the same work needs at least 20 seconds.

- They help with **waiting**, not with heavy calculation. They do not make one task faster.
- Do not pool them. Make a new one for each task.
- To protect a database, limit with a `Semaphore`, not with a small pool.
- In Java 21 to 23, waiting inside `synchronized` keeps the real thread busy. That is **pinning**. Java 24 fixed it for `synchronized`.

## Your toolbox

| Tool | Like | Use it for |
|---|---|---|
| `ReentrantLock` | A key with extras | `tryLock`, time limits, fairness |
| `ReadWriteLock` | Many readers or one writer | Read often, written rarely |
| `Semaphore` | A car park with N places | At most N at a time |
| `CountDownLatch` | A countdown, once | Wait until N things are done |
| `CyclicBarrier` | Friends meeting before each stage | Threads that go on together, again and again |
| `BlockingQueue` | A shelf between baker and seller | Producer and consumer |
| `ConcurrentHashMap` | Lockers with their own keys | A shared map |
| `CopyOnWriteArrayList` | A new notice for each change | Many reads, very few writes |
| `LongAdder` | Several tally counters | Very busy counting |

```real A lock with a time limit
ReentrantLock lock = new ReentrantLock();
if (lock.tryLock(1, TimeUnit.SECONDS)) {
    try {
        System.out.println("working");
    } finally {
        lock.unlock();              // always in finally
    }
} else {
    System.out.println("busy, try later");
}
===
working
```

## Practice

```problem pooldecide | What does the pool do? | medium
A new task arrives. Return `new thread`, `queue`, `extra thread` or `reject`, just as `ThreadPoolExecutor` decides. All threads that exist are busy.
fn: String decide(int threads, int waiting, int core, int queueSize, int max)
test: 1, 0, 2, 10, 4 => "new thread"
test: 2, 3, 2, 10, 4 => "queue"
test: 2, 10, 2, 10, 4 => "extra thread"
test: 4, 10, 2, 10, 4 => "reject"
hint: Follow the order: core, queue, maximum, reject.
hint: The queue has space if waiting < queueSize.
after: The queue comes before the extra threads. That surprises nearly everybody.
java:
String decide(int threads, int waiting, int core, int queueSize, int max) {
  if (threads < core) return "new thread";
  if (waiting < queueSize) return "queue";
  if (threads < max) return "extra thread";
  return "reject";
}
```

```problem hits | One safe step | easy
Count the visits per page in a `ConcurrentHashMap` and return the count for `page`. Use one method for “read, add, write”, so that it would also be right with many threads.
fn: int visits(List<String> log, String page)
test: ["home", "shop", "home"], "home" => 2
test: ["home"], "shop" => 0
test: [], "home" => 0
hint: merge(page, 1, Integer::sum) is one step for all other threads.
hint: getOrDefault(page, 0) for pages nobody visited.
after: get and then put would be two steps. Another thread could come in between.
java:
int visits(List<String> log, String page) {
  Map<String, Integer> hits = new ConcurrentHashMap<>();
  for (String p : log) hits.merge(p, 1, Integer::sum);
  return hits.getOrDefault(page, 0);
}
```

```quiz 5,000 tasks each wait two seconds for another server. What helps most?
* Virtual threads | Right. Waiting costs them almost nothing, so all can wait at the same time.
- A pool with as many threads as cores | That is good for calculating. Here nearly all tasks would stand in the queue.
- parallelStream() | It uses a small shared pool. Slow calls would block it for everybody else too.
```

?* Why use an ExecutorService instead of creating threads?
Threads are expensive, so a pool uses them again. It also limits how many run, queues the rest, and gives results as `Future`.

?* What are the main parameters of ThreadPoolExecutor?
Core size, maximum size, keep-alive time for extra threads, the work queue, a thread factory and a rejection policy. Extra threads start only when the queue is full.

?* Future vs CompletableFuture?
With a `Future` you can only wait using `get()`. A `CompletableFuture` can run the next step by itself, combine several results, handle errors and set time limits.

?* What are virtual threads? When should you use them?
Light threads managed by the JVM, final in Java 21. While one waits, its real thread serves others. Use them for many tasks that mostly wait, such as web requests. They do not help with heavy calculation.

?* synchronized vs ReentrantLock?
Both let one thread in at a time, and both let the holder enter again. `ReentrantLock` adds `tryLock`, time limits, interruptible waiting, fairness and several conditions, but you must unlock in `finally`.

?* What is an atomic class? What is CAS?
`AtomicInteger` and friends change one variable safely without locks. Compare-and-swap means: write the new value only if the old one is still what I read, otherwise try again.

? shutdown() vs shutdownNow()?
`shutdown` takes no new tasks and finishes the waiting ones. `shutdownNow` interrupts running tasks and returns those that never started.

? CountDownLatch vs CyclicBarrier?
A latch counts down once and cannot be reset. A barrier makes a group of threads wait for each other, and can be used again.

? thenApply vs thenCompose?
`thenApply` is for a function that returns a plain value. `thenCompose` is for one that returns another `CompletableFuture`, so you do not get a future inside a future.

? What is the ABA problem?
A value goes from A to B and back to A, and CAS thinks nothing happened. `AtomicStampedReference` adds a version number to notice it.

? What is pinning?
A virtual thread that waits but cannot leave its real thread. Before Java 24, `synchronized` could cause it. Native calls still can.

? What is the ForkJoinPool?
A pool for work that splits into smaller pieces. Idle threads steal tasks from busy ones. Parallel streams and `CompletableFuture` use its common pool by default.

? What is structured concurrency?
Treating several subtasks as one unit: if one fails, the others are cancelled, and none outlives the block. It is still a preview feature in Java 27.

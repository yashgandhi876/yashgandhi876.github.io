@chapter concurrency | Executors, futures and virtual threads | Let Java manage the cooks
Hiring a new cook for every plate is slow. Restaurants keep a team and give them orders. An **executor** is that team: you hand in tasks, and its threads do them.
```java Tasks in, futures out
import java.util.*;
import java.util.concurrent.*;
---
try (ExecutorService pool = Executors.newFixedThreadPool(3)) {     // closes itself, Java 19
    Future<Integer> f = pool.submit(() -> 6 * 7);                 // a receipt for a later result
    System.out.println(f.get());                                  // waits until it is ready

    List<Callable<String>> jobs = List.of(() -> "tea", () -> "bun");
    for (Future<String> r : pool.invokeAll(jobs)) System.out.print(r.get() + " ");
}
```
```out
42
tea bun 
```
@topic What happens to a new task?
`ThreadPoolExecutor` decides in an order that surprises people:
1. Fewer threads than `corePoolSize`? Start one.
2. Otherwise, is there space in the queue? The task waits there.
3. Queue full, and fewer than `maximumPoolSize`? Start an extra thread.
4. All full? The **rejection policy** decides; by default it throws `RejectedExecutionException`.
So with an endless queue, the maximum is never used. `newFixedThreadPool` has an endless queue: tasks can pile up until memory runs out. In production, set a limit.
**How many threads?** For processor-heavy work, about one for each core. For work that mostly waits, many more, or virtual threads.
@topic CompletableFuture: when this is done, do that
```java Two calls at the same time, then combine
import java.util.concurrent.*;
static CompletableFuture<Integer> price(String item) {
    return CompletableFuture.supplyAsync(() -> item.equals("tea") ? 20 : 30);
}
---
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
```
```out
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
@topic Virtual threads, Java 21
A normal (**platform**) thread is a real thread of the operating system and reserves a lot of memory, often around 1 MB for its stack. A few thousand is a lot. A **virtual** thread is a small Java object. You can have a million.
The trick: when a virtual thread waits for a database or a website, it steps off its real thread, and that thread helps someone else. Compare:
@demo virtual
```java Ten thousand waiting tasks
import java.time.*;
import java.util.concurrent.*;
---
Instant start = Instant.now();
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) pool.submit(() -> { Thread.sleep(200); return 1; });
}                                                       // waits for all of them
long ms = Duration.between(start, Instant.now()).toMillis();
System.out.println(ms < 10_000 ? "done in a few seconds at most" : "slow");
```
```out
done in a few seconds at most
```
With 100 platform threads, the same work needs at least 20 seconds.
- They help with **waiting**, not with heavy calculation. They do not make one task faster.
- Do not pool them. Make a new one for each task.
- To protect a database, limit with a `Semaphore`, not with a small pool.
- In Java 21 to 23, waiting inside `synchronized` keeps the real thread busy. That is **pinning**. Java 24 fixed it for `synchronized`.
@topic Your toolbox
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
```java A lock with a time limit
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
---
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
```
```out
working
```
@can
- Tell the order: core threads, queue, extra threads, rejection
- Write two parallel calls with `CompletableFuture` and a fallback
- Explain when virtual threads help and when they do not
@qa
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

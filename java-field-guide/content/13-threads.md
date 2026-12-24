@chapter threads | Threads and locks | Two cooks, one pan
A **thread** is a cook following a recipe. With two cooks you can serve more guests, but they share one kitchen. Trouble starts when both reach for the same pan.
```java Starting a thread
Thread t = new Thread(() -> System.out.println("from " + Thread.currentThread().getName()), "cook-1");
t.start();          // starts a new thread
t.join();           // wait until it has finished
t = new Thread(() -> System.out.println("from " + Thread.currentThread().getName()), "cook-2");
t.run();            // mistake: just a normal method call
```
```out
from cook-1
from main
```
@topic The life of a thread
@flow NEW:made, not started > RUNNABLE:running or ready > TERMINATED:finished
From RUNNABLE, a thread can step aside and come back:
| State | Why | How it comes back |
|---|---|---|
| BLOCKED | Waits to enter a `synchronized` block | The lock becomes free |
| WAITING | `wait()`, `join()`, `LockSupport.park()` | `notify`, or the other thread ends |
| TIMED_WAITING | `sleep(100)`, `wait(100)`, `join(100)` | The same, or the time is up |
@topic The race: count++ is three steps
`count++` looks like one step. It is really **read**, **add**, **write**. If two threads mix these steps, one update disappears. Make it happen yourself:
@demo race
```java Broken, and two ways to fix it
import java.util.concurrent.atomic.AtomicInteger;
class Counter {
    private int safe;
    final AtomicInteger atomic = new AtomicInteger();
    synchronized void add() { safe++; }           // one thread at a time
    synchronized int get()  { return safe; }
}
---
Counter c = new Counter();
Runnable work = () -> { for (int i = 0; i < 100_000; i++) { c.add(); c.atomic.incrementAndGet(); } };
Thread a = new Thread(work), b = new Thread(work);
a.start(); b.start();
a.join();  b.join();
System.out.println(c.get() + " " + c.atomic.get());   // without protection it would usually be less
```
```out
200000 200000
```
@topic synchronized
Every object has one built-in lock, like a bathroom with one key. `synchronized` takes the key, runs the block, and hangs the key back, even after an exception.
- On a normal method, the key belongs to `this`.
- On a static method, it belongs to the `Class` object.
- On a block, you choose: `synchronized (lock) { ... }`. Use a `private final Object lock`, so no other code can take it.
All code that touches the shared data must use the **same** lock. Locking only the writer is not enough.
@topic volatile: seeing the latest value
Each processor core keeps notes near itself for speed. One thread may change a value while another keeps reading its old note. `volatile` says: always share the newest value.
```java A stop button that works
class Worker extends Thread {
    private volatile boolean running = true;      // without volatile, the loop may never see the change
    void stopNow() { running = false; }
    @Override public void run() {
        while (running) Thread.onSpinWait();
        System.out.println("stopped");
    }
}
---
Worker w = new Worker();
w.start();
Thread.sleep(50);
w.stopNow();
w.join();
```
```out
stopped
```
`volatile` does not make `count++` safe. It makes the steps visible, but does not join them into one.
| | Everyone sees the newest value | Several steps as one | Can make others wait |
|---|---|---|---|
| `volatile` | Yes | No | No |
| `AtomicInteger` | Yes | Yes, for one variable | No |
| `synchronized` | Yes | Yes, for a whole block | Yes |
@topic Happens-before, simply
The Java Memory Model answers one question: when is thread B sure to see what thread A did? Only when there is a **happens-before** link between them. The common links:
- Leaving a `synchronized` block, then another thread entering one on the **same** lock.
- Writing a `volatile` field, then reading it.
- `start()` comes before everything in the new thread. Everything in a thread comes before `join()` returns.
Without a link, B may see old values, or see them in a strange order.
@topic Deadlock
Rhea holds the pan and waits for the spoon. Amit holds the spoon and waits for the pan. Nobody ever eats.
@demo deadlock
Four ways out: always take locks in the **same order**, hold them for a short time, use `tryLock` with a time limit, or share less.
To find a deadlock in a running app, take a thread dump: `jcmd <pid> Thread.print`. It says “Found one Java-level deadlock” and names the threads.
@topic wait and notify
With `wait()` a thread gives back the lock and sleeps until another thread calls `notifyAll()`. Always wait inside a **loop** that checks the condition again, because a thread can wake up without a reason.
```java A shelf with one place
class Shelf {
    private String item;
    synchronized void put(String s) throws InterruptedException {
        while (item != null) wait();
        item = s;
        notifyAll();
    }
    synchronized String take() throws InterruptedException {
        while (item == null) wait();
        String s = item;
        item = null;
        notifyAll();
        return s;
    }
}
---
Shelf shelf = new Shelf();
Thread baker = new Thread(() -> {
    try { for (String s : new String[]{"bun", "cake"}) shelf.put(s); } catch (InterruptedException e) { }
});
baker.start();
System.out.println(shelf.take() + " " + shelf.take());
```
```out
bun cake
```
In real projects use `BlockingQueue`, which does all this for you. In interviews you still need to explain it.
@can
- Show on paper how two `count++` lose an update
- Say what `volatile` fixes and what it does not
- Explain a deadlock and two ways to prevent it
@qa
?* What is the difference between a process and a thread?
A process is a running program with its own memory. Threads live inside a process and share its heap, while each has its own stack.
?* What is the difference between start() and run()?
`start()` makes a new thread, and that thread calls `run()`. Calling `run()` yourself is a normal method call in the current thread. Calling `start()` twice throws `IllegalThreadStateException`.
?* What is a race condition?
The result depends on which thread happens to run first. The usual cause is several steps, like read, add, write, on shared data with no protection.
?* synchronized vs volatile?
`volatile` makes reads and writes of one field visible to all threads. `synchronized` also lets only one thread at a time run a block, so several steps act as one.
?* What is a deadlock? How do you prevent it?
Threads wait for each other’s locks forever. Take locks in one fixed order, hold them briefly, and use `tryLock` with a timeout.
?* wait() vs sleep()?
`wait()` belongs to Object, must be called while holding that object’s lock, and releases it. `sleep()` belongs to Thread, works anywhere, and keeps every lock it holds.
?* Runnable vs Callable?
`Runnable.run()` returns nothing and cannot throw checked exceptions. `Callable.call()` returns a value and can. A `Callable` goes to an executor, which gives you a `Future`.
? What is a daemon thread?
A helper thread. The JVM exits when only daemon threads are left, without waiting for them. Virtual threads are always daemon threads.
? How do you stop a thread?
Ask it politely: call `interrupt()`, and let its code check `Thread.interrupted()` or handle `InterruptedException` and finish. `Thread.stop()` no longer works.
? What should you do in catch (InterruptedException e)?
Finish the work and pass the signal on: rethrow it, or call `Thread.currentThread().interrupt()`. Do not leave the block empty in real code.
? notify vs notifyAll?
`notify` wakes one waiting thread, chosen by the JVM. `notifyAll` wakes all, and each checks its condition. `notifyAll` is the safer choice.
? What are livelock and starvation?
Livelock: threads keep reacting to each other and make no progress, like two people stepping aside in a corridor. Starvation: a thread never gets its turn because others always go first.
? What is ThreadLocal, and what is its danger?
A variable with a separate value for each thread. In a pool the thread lives on, so the old value stays: call `remove()` in `finally`. Java 25 adds `ScopedValue`, which cleans up by itself.

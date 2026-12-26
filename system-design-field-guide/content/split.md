= One notebook for the whole class gets worn out. You can **copy** it, so that many can read at once. Or you can **cut** it: A to M goes to Asha, N to Z to Ben. Copying is replication, cutting is sharding. Large systems do both.

## Copy: one leader, several followers

```sys Writes go to the leader, reads to the followers. | An app sends writes to the leader and reads to two followers. The leader sends each change to the followers.
app 0,1 app App
l 1,1 store Leader / takes writes
f1 2,0 store Follower 1 / reads
f2 2,2 store Follower 2 / reads
app > l : write
l ~> f1 : copy
l ~> f2 : copy
```

The usual form: one **leader** takes all writes, and the **followers** repeat them. This gives you more reading power and a spare if the leader dies. It doesn't help with writes, because each copy has to do all of them.

**When does the leader say “saved”?**

| | It waits for | Result |
|---|---|---|
| Asynchronous | nobody | quick, but the last moment may be lost if the leader dies |
| Synchronous | the followers | nothing is lost, but one slow follower slows down everybody |
| In between | one of them, or a majority | the usual choice for important data |

**Lag** is the time a follower is behind. It causes a well-known mistake: you save your profile, the next page reads from a follower, and your change is gone. Ways out: read your **own** data from the leader for a short time, or stay with a follower that has already got your change.

## More than one leader

| | Who takes writes | Good for | Trouble |
|---|---|---|---|
| Single leader | one | nearly everything | the leader is the limit |
| Multi-leader | one in each region | users write close to home, also offline | two people change the same thing: **conflict** |
| Leaderless | any, and several at once | always able to write | you must compare versions when reading |

For conflicts there are three ways: the last one wins (simple, but one change is lost), merge them (a shopping basket: keep both things), or ask the user. Types of data that always merge cleanly are called **CRDTs**. Tools for writing together use such ideas.

## Cut: sharding

If the data or the writes don't fit on one machine, you cut. The big question is **by what**: the **shard key**.

| Way | How | Strong | Weak |
|---|---|---|---|
| Range | A to F, G to M, … or by month | ranges are easy to read | all new rows land on the last shard |
| Hash | calculate a number from the key | spreads evenly | “all from May” must ask every shard |
| Directory | a table says who is where | you can move single customers | the table itself must be quick and safe |
| By place | Europe here, India there | close to the user, follows the law | places are not equally large |

A good key is in nearly every question, has many different values, and spreads the load evenly. For a chat it is the conversation: all messages of one conversation are together. For a shop it is the customer. How MongoDB does it in practice is in [its guide](../mongodb-field-guide/sharding.html).

**Hot key:** even with a good key, one celebrity or one sold-out concert can overload a single shard. Ways out: cache it, or cut this one key into ten pieces (`concert42-0` to `concert42-9`), and add them up when reading.

! Sharding is a one-way street for years: no simple joins, no simple transactions, and every change of the key means moving everything. First try a better query, a bigger machine, a cache, and read copies.

## Which machine has it? Consistent hashing

The obvious way: `hash(key) % number of machines`. It works, until you add a machine. Then nearly **every** key gets another number, and everything moves at once.

**Consistent hashing** puts machines and keys on a ring. Each key belongs to the next machine clockwise. A new machine takes over only a piece from one neighbour.

@demo ring

One piece is still missing: with only a few points on the ring, one machine may get half of it by bad luck. So each machine stands on the ring many times, for example 100 times, with different names. These are **virtual nodes**. If a machine dies, its work is spread over all others, and not only on one neighbour.

```problem ring | The ring | medium
Machines stand on a ring from 0 to 359. A key at place `p` belongs to the first machine at `p` or after it. After the last machine it goes on with the first. Each machine is given as `name:place`. Return the names for all keys.
fn: List<String> owners(List<String> machines, int[] keys)
test: ["A:90", "B:180", "C:270"], [10, 90, 91, 200] => ["A", "A", "B", "C"]
test: ["A:90", "B:180", "C:270"], [300, 359, 0] => ["A", "A", "A"]
test: ["B:180", "D:45"], [100, 200, 45] => ["B", "D", "D"]
test: ["X:5"], [0, 5, 6] => ["X", "X", "X"]
hint: A TreeMap from place to name is sorted. ceilingEntry(p) gives the first at p or after.
hint: If ceilingEntry returns null, you are past the last one: take firstEntry().
after: With a TreeMap each question is O(log n). For virtual nodes you put each machine in many times.
java:
List<String> owners(List<String> machines, int[] keys) {
  TreeMap<Integer, String> ring = new TreeMap<>();
  for (String m : machines) {
    String[] p = m.split(":");
    ring.put(Integer.parseInt(p[1]), p[0]);
  }
  List<String> out = new ArrayList<>();
  for (int k : keys) {
    Map.Entry<Integer, String> e = ring.ceilingEntry(k);
    if (e == null) e = ring.firstEntry();
    out.add(e.getValue());
  }
  return out;
}
```

## Ids when there is no single counter

One database can count 1, 2, 3. With ten machines, who counts?

| Way | Looks like | Strong | Weak |
|---|---|---|---|
| UUID v4 | `f47ac10b-…`, random | nobody has to agree | long, not sorted, spreads writes all over an index |
| UUID v7 | starts with the time | sorted by time, a standard | 128 bits long |
| Snowflake | time + machine + counter in 64 bits | short, sorted by time | each machine needs its own number and a good clock |
| Blocks | each server fetches 1,000 numbers at once | short, simple | gaps after a restart |

```problem snow | Build a Snowflake id | hard
An id has 41 bits of time, then 10 bits for the machine, then 12 bits for a counter. `next(now)` gets the time in milliseconds. In the same millisecond the counter goes up from 0. In a new millisecond it begins at 0 again. If the clock goes **backwards**, return -1. After 4,096 ids in one millisecond also return -1.
cls: Ids
op: Ids(int machine)
op: long next(long now)
test: Ids(1); next(1); next(1); next(2) => [4198400, 4198401, 8392704]
test: Ids(0); next(5); next(4); next(5) => [20971520, -1, 20971521]
test: Ids(3); next(0); next(0); next(1) => [12288, 12289, 4206592]
hint: Shift the time by 22 places (10 + 12), the machine by 12, and join them with |.
hint: Remember the last time and the counter. Start with last = -1.
after: 4,096 ids per millisecond and machine, with nobody to ask. Because the time stands in front, the ids sort by time.
java:
class Ids {
  private final long machine;
  private long last = -1, count = 0;
  Ids(int machine) { this.machine = machine; }
  long next(long now) {
    if (now < last) return -1;
    if (now == last) {
      if (count == 4095) return -1;
      count++;
    } else {
      last = now;
      count = 0;
    }
    return (now << 22) | (machine << 12) | count;
  }
}
```

```quiz A shop shards its orders by date. What happens on the day of the big sale?
* All orders go to the shard of today, and the others have nothing to do | Hash the customer or order id instead. Then the load is spread.
- It spreads evenly, because there are many orders | They all have the same date.
- Old orders get slow | They are on other machines, which are bored.
```

?* What is the difference between replication and sharding?
Replication copies the same data to several machines, for reading and for safety. Sharding splits it, so each machine has another part, for size and for writes. Usually each shard is also replicated.

?* What is consistent hashing, and why do you need it?
Keys and machines are on a ring, and each key belongs to the next machine. When a machine comes or goes, only its neighbour's keys move, about one part in n. With `hash % n` nearly everything would move. Virtual nodes make it even.

?* How do you choose a shard key?
It is in nearly every question, has many values, spreads reads and writes evenly, and doesn't change. For a chat I take the conversation id, for a shop the customer id. The date is a bad choice, because all new data lands in one place.

? How do you create unique ids on many machines?
UUID v7 or Snowflake ids: time in front, then something that makes them unique, such as a random part or machine number and counter. No machine has to ask another, and they sort by time.

? What is replication lag, and how do users notice?
A follower is a little behind the leader. The user saves something and doesn't see it on the next page. I read a user's own data from the leader for a moment, or wait until the follower has caught up.

? What is a hot key?
One key that gets much more traffic than others, such as a celebrity. Its shard is overloaded while the others rest. I cache it, or split it into several keys and add them up when reading.

? What are virtual nodes?
Each machine stands many times on the ring. That evens out the share of each one, and when a machine fails its load is spread over all the others.

?+ What does sharding cost you?
Joins and transactions over shards get hard, some questions must ask all shards, moving data is delicate, and there is more to run. So I do it last, after indexes, a bigger machine, caching and read copies.

?+ Two leaders changed the same row. Who wins?
“Last write wins” is simple but loses one change, and clocks are never exactly equal. Better: merge if the data allows it, or keep both versions and let the program or the user decide.

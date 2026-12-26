= Two friends look at the same last cinema seat, each on their own phone. Both see “free”. Both tap. Who gets it? And if the first one then goes to make tea instead of paying? The classes are easy here. The hard part is time.

## The need

A user looks for a film, chooses a show, chooses seats, and pays. **No seat may ever be sold twice.** Whoever chooses seats has five minutes to pay. We leave out: reviews, food, refunds.

## Film, show, seat

```sys A Seat belongs to the hall. Whether it is taken belongs to the show. | A Show knows a Movie and a Hall and owns ShowSeats. A ShowSeat knows a Seat and has a status. A Booking has ShowSeats and a user.
mov 0,0 class Movie | title, minutes
show 1,0 class Show | movie, hall, start | freeSeats()
hall 1,1 class Hall | name, seats
ss 2,0 class ShowSeat | seat, status, until, holder | hold(), sell()
seat 0,1 class Seat | row, number, kind
bk 2,1 class Booking | user, seats, total, state | pay(), cancel()
show knows mov
show knows hall
show owns ss
hall owns seat
bk has ss
```

The trap from [the chapter on classes](words.html) again: seat 7 exists once in the hall, but it can be sold for each show. So the status can't be in `Seat`. A class in between holds it: `ShowSeat`.

## The life of a seat

```sys A seat for one show. The way back from held to free runs by itself when the time is over. | Free goes to held when chosen. Held goes to sold when paid, or back to free after five minutes.
f 0,0 app FREE
h 1,0 queue HELD / for 5 minutes
s 2,0 store SOLD
f <> h : hold, or time over
h > s : paid
```

! Don't let a timer run for each seat. Store **until when** the hold is valid. A hold that has run out counts as free, at the moment when somebody asks. A slow clean-up job may tidy up later, but nothing depends on it.

@demo seats

## Two at the same moment

The mistake is always the same: **first look, then act**, and between the two somebody else acts.

| Way | How | Good when |
|---|---|---|
| One lock in the program | `synchronized` around looking and taking | there is only one server |
| Row lock | `SELECT … FOR UPDATE`, then change, then commit | short steps, few people want the same row |
| Version or condition | `UPDATE … WHERE status = 'FREE'`, then count the changed rows | many read, few collide |
| Unique key | a table of bookings with `UNIQUE (show_id, seat_id)` | the last safety net, always |

```show The change with a condition. Only one of the two gets “1 row”
UPDATE show_seat
SET    status = 'HELD', holder = 'rhea', held_until = now() + interval '5 minutes'
WHERE  show_id = 88 AND seat_id = 7
AND    (status = 'FREE' OR (status = 'HELD' AND held_until < now()));

# 1 row changed: it is yours.   0 rows changed: somebody else was quicker.
```

The database runs these two one after the other. The second one finds a row that no longer fits. More on locks is in the [SQL](../sql-field-guide/transactions.html) and [Spring Boot](../spring-boot-field-guide/locks.html) guides.

**Three seats at once:** all or none. Do it in one transaction, and always take the rows in the **same order** (by seat number). Otherwise two people who want 7 and 8 wait for each other for ever.

## What if the money comes late?

Rhea pays at 4:58. The answer of the bank comes at 5:03. The hold is over, and the seat may be gone. Ways out: keep the hold a little longer than you show (7 minutes for “5 minutes”), extend it when the payment starts, and if it still goes wrong, pay the money back at once.

```seq Paying. The hold is made longer before the money moves. | The user pays. The booking service extends the hold, charges the bank, marks the seats as sold and sends the tickets.
who: User | Booking | Seats | Bank
User > Booking : pay
Booking > Seats : extend hold by 3 min
Seats ~> Booking : ok
Booking > Bank : charge, with a key
Bank ~> Booking : paid
Booking > Seats : HELD to SOLD
Booking ~> User : your tickets
```

## Now you

```problem show | Hold, pay, too late | hard
Write `Show`. Times are in minutes. `hold(seats, who, now)` holds all the seats for 5 minutes, or none. It returns `held` or `taken`. A hold is valid while `now` is **less than** its start + 5. Your own valid hold counts as free for you, and begins anew. `pay(who, now)` sells all seats that this person holds at this time and returns how many. `free(now)` returns the number of free seats.
cls: Show
op: Show(int seats)
op: String hold(int[] seats, String who, int now)
op: int pay(String who, int now)
op: int free(int now)
test: Show(3); hold([1, 2], "rhea", 0); hold([2, 3], "amit", 1); free(1); pay("rhea", 4); free(4) => ["held", "taken", 1, 2, 1]
test: Show(2); hold([1], "rhea", 0); hold([1], "amit", 4); hold([1], "amit", 5); pay("rhea", 6); pay("amit", 6) => ["held", "taken", "held", 0, 1]
test: Show(2); hold([1], "rhea", 0); pay("rhea", 1); hold([1], "amit", 100); free(100) => ["held", 1, "taken", 1]
test: Show(1); hold([1], "rhea", 0); hold([1], "rhea", 3); hold([1], "amit", 6); free(7); free(8) => ["held", "held", "taken", 0, 1]
hint: For each seat store: holder, until, sold.
hint: Two loops in hold: first check all seats, then take all. Never take while you are still checking.
hint: A seat is available if it isn't sold and (nobody holds it, or the time is over, or it is you).
after: No timer anywhere. An old hold simply doesn't count any more.
java:
class Show {
  static class Seat {
    String holder;
    int until = 0;
    boolean sold = false;
    boolean heldBy(String who, int now) { return !sold && who.equals(holder) && now < until; }
    boolean open(int now) { return !sold && (holder == null || now >= until); }
  }
  private final Seat[] all;
  Show(int seats) {
    all = new Seat[seats];
    for (int i = 0; i < seats; i++) all[i] = new Seat();
  }
  String hold(int[] seats, String who, int now) {
    for (int n : seats) {
      Seat s = all[n - 1];
      if (!s.open(now) && !s.heldBy(who, now)) return "taken";
    }
    for (int n : seats) {
      all[n - 1].holder = who;
      all[n - 1].until = now + 5;
    }
    return "held";
  }
  int pay(String who, int now) {
    int count = 0;
    for (Seat s : all) if (s.heldBy(who, now)) { s.sold = true; count++; }
    return count;
  }
  int free(int now) {
    int count = 0;
    for (Seat s : all) if (s.open(now)) count++;
    return count;
  }
}
```

## From the class to the big picture

When a star goes on tour, a million people come at 10 o'clock for 50,000 seats. No lock in the world makes this pleasant. Now high-level ideas come in:

- A **waiting room** in front: everybody gets a place in a queue, and only as many are let in as the system can bear.
- The **seat map** may come from a cache and be two seconds old. The **hold** always asks the truth.
- **Shard by show**: all seats of one show are on one machine, so one normal transaction is enough.
- “Any two seats together” is easier than “exactly seat 7 and 8”: fewer people fight for the same row.

```quiz The seat map shows seat 12 as free, but the hold fails with “taken”. Is this a bug?
- Yes, the map must always be exact | Even then somebody could be quicker while you are still thinking.
- Yes, so lock each seat that somebody looks at | Then a few curious people would block the whole hall.
* No. The map is a quick copy, and the hold asks the truth. Show a kind message and refresh the map | Being exact everywhere would cost much and still change nothing: between looking and tapping there are always seconds.
```

?* How do you prevent two people from booking the same seat?
Checking and taking must be one step. In the database: an update with the condition that it is still free, and I look at whether one row was changed. In addition a unique key on show and seat. During payment the seat is held for some minutes.

?* Why do you need a class between show and seat?
A seat belongs to the hall, but whether it is taken depends on the show. So `ShowSeat` holds status, holder and time. Without it a seat could be sold only once for ever, or prices per show wouldn't be possible.

?* How do you end a hold after five minutes?
I store until when it is valid and compare when somebody asks. An old hold counts as free. A job may clean up later. A timer per seat would be lost at a restart.

? Pessimistic or optimistic locking for seats?
Holding is one short step, so an update with a condition (optimistic) is enough and nobody waits. For a very hot show, where nearly everybody collides, a queue in front helps more than any kind of lock.

? A user wants four seats, and the third is gone. What do you do?
All or none: one transaction, and roll back if one is missing. The rows are locked in the same order, so that there is no deadlock. Then I offer four others that are together.

? Which states does a booking have?
Created (seats held), waiting for payment, confirmed, expired, cancelled, paid back. I write down the allowed steps in one place, and changes go through a condition on the old state.

?+ The payment worked, but your server crashed before it marked the seats as sold. What now?
The payment was started with a key that is stored with the booking. After the restart, a job looks for bookings that have been waiting too long and asks the bank with this key. If paid: sell the seats, or if they are gone, pay back.

?+ Could you do the hold in Redis instead?
Yes, a key per show and seat with an expiry of five minutes, only set if it doesn't exist. That is quick and ends by itself. The sale is still written in the database with the unique key, because Redis may forget something in a crash.

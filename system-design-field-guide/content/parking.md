= A guard at the gate, a slip of paper with the time on it, and a till at the exit. Everybody has parked a car once, so nobody has to explain it. That is why it is the most famous low-level question. It looks harmless, but nearly everything from the last chapters is in it.

## First ask

The task says only “design a parking lot”. Before you write a class, ask. These answers are typical:

| Question | Answer for this chapter |
|---|---|
| Which vehicles? | motorbike, car, truck |
| Which spots? | small, medium, large. A vehicle may also take a larger spot |
| Several floors? | yes |
| How is it paid? | by the hour, a started hour counts in full, price depends on the vehicle |
| Several entrances? | at first one, but it must be possible later |
| What do we leave out? | booking ahead, number plate cameras, payment by card |

## The objects

Play it through in your head: a car comes, gets a ticket, stands on a spot, leaves, pays.

```sys The parking lot. The rules that may change (which spot, which price) are interfaces. | A ParkingLot owns Floors, a Floor owns Spots. A Ticket knows the vehicle and the spot. The lot uses the interfaces SpotFinder and Pricing.
find 0,0 iface SpotFinder | | find(floors, vehicle)
lot 1,0 class ParkingLot | floors, open tickets | enter(vehicle), leave(ticket)
price 0,1 iface Pricing | | cost(ticket, now)
floor 2,0 class Floor | number, spots | free(size)
spot 3,0 class Spot | id, size, vehicle | fits(vehicle), take(), clear()
tick 1,1 class Ticket | id, vehicle, spot, start | hours(now)
lot uses find
lot uses price
lot owns floor
floor owns spot
lot owns tick
```

Why like this?

- **`Spot` knows if a vehicle fits.** It has the size, so it answers.
- **`SpotFinder` is an interface.** Today “the first free one from the bottom”, tomorrow “nearest to the lift”. This is the strategy pattern.
- **`Pricing` is an interface.** Prices are what the owner will change first.
- **`Ticket` remembers the spot and the start.** Then at the exit you needn't search.

! Do you need `Car extends Vehicle`, `Truck extends Vehicle`? Only if they **do** different things. Here they differ only in size and price, so an enum is enough. Say this in the interview. It shows that you think before you draw a family tree.

@demo lot

## The whole thing as code

```java A small parking lot that runs
enum Size { SMALL, MEDIUM, LARGE }
enum Kind {
  BIKE(Size.SMALL, 10), CAR(Size.MEDIUM, 20), TRUCK(Size.LARGE, 50);
  final Size size; final int perHour;
  Kind(Size size, int perHour) { this.size = size; this.perHour = perHour; }
}

class Spot {
  final String id; final Size size; private String plate;
  Spot(String id, Size size) { this.id = id; this.size = size; }
  boolean fits(Kind k) { return plate == null && size.ordinal() >= k.size.ordinal(); }
  void take(String p) { plate = p; }
  void clear() { plate = null; }
}

record Ticket(int id, Kind kind, Spot spot, int start) {
  int hours(int now) { return Math.max(1, (now - start + 59) / 60); }
}

interface SpotFinder { Spot find(List<Spot> spots, Kind kind); }
interface Pricing { int cost(Ticket t, int now); }

class ParkingLot {
  private final List<Spot> spots; private final SpotFinder finder; private final Pricing pricing;
  private final Map<Integer, Ticket> open = new HashMap<>();
  private int next = 1;
  ParkingLot(List<Spot> spots, SpotFinder finder, Pricing pricing) {
    this.spots = spots; this.finder = finder; this.pricing = pricing;
  }
  Ticket enter(String plate, Kind kind, int now) {
    Spot s = finder.find(spots, kind);
    if (s == null) return null;                       // full
    s.take(plate);
    Ticket t = new Ticket(next++, kind, s, now);
    open.put(t.id(), t);
    return t;
  }
  int leave(int ticketId, int now) {
    Ticket t = open.remove(ticketId);
    if (t == null) throw new IllegalArgumentException("unknown ticket " + ticketId);
    t.spot().clear();
    return pricing.cost(t, now);
  }
}

void main() {
  List<Spot> spots = List.of(new Spot("0-1", Size.SMALL), new Spot("0-2", Size.MEDIUM), new Spot("1-1", Size.LARGE));
  SpotFinder smallestFirst = (all, kind) -> {
    Spot best = null;
    for (Spot s : all) if (s.fits(kind) && (best == null || s.size.ordinal() < best.size.ordinal())) best = s;
    return best;
  };
  ParkingLot lot = new ParkingLot(spots, smallestFirst, (t, now) -> t.hours(now) * t.kind().perHour);

  Ticket a = lot.enter("KA-01", Kind.CAR, 0);
  Ticket b = lot.enter("KA-02", Kind.CAR, 5);
  System.out.println(a.spot().id + " and " + b.spot().id);
  System.out.println("third car: " + lot.enter("KA-03", Kind.CAR, 6));
  System.out.println("pays " + lot.leave(a.id(), 61));
  System.out.println("now on " + lot.enter("KA-03", Kind.CAR, 62).spot().id);
}
===
0-2 and 1-1
third car: null
pays 40
now on 0-2
```

Times are minutes, to keep it small. In a real program take `Instant`, and pass in a `Clock`, so that tests can set the time.

Notice how the first car after 61 minutes pays for two hours. Such edges are what interviewers try out.

## Now you

```problem price | The price with a daily limit | medium
Calculate what a vehicle pays. The first hour costs `first`, each further started hour costs `next`. In any 24 hours nobody pays more than `max`. A new day of 24 hours starts again with the price for the first hour. `minutes` is at least 1.
fn: int cost(int minutes, int first, int next, int max)
test: 1, 30, 20, 200 => 30
test: 60, 30, 20, 200 => 30
test: 61, 30, 20, 200 => 50
test: 600, 30, 20, 200 => 200
test: 1440, 30, 20, 200 => 200
test: 1500, 30, 20, 200 => 230
hint: Whole days first: minutes / 1440 times the price of a full day.
hint: A full day is not always max. If the hours are cheap, 24 hours may cost less.
after: Such rules belong into a Pricing class of their own. The parking lot never hears of them.
java:
int cost(int minutes, int first, int next, int max) {
  int days = minutes / 1440, rest = minutes % 1440;
  return days * part(1440, first, next, max) + (rest == 0 ? 0 : part(rest, first, next, max));
}
int part(int minutes, int first, int next, int max) {
  int hours = (minutes + 59) / 60;
  return Math.min(max, first + (hours - 1) * next);
}
```

```problem lot | Write the parking lot | hard
Write `Lot` with a number of small, medium and large spots. `enter(plate, kind)` with `bike`, `car` or `truck` returns the spot, for example `S1`, `M2` or `L1`, or `full`. A vehicle takes the smallest size that fits and has room, and there the lowest free number. If the plate is already inside, return `already inside`. `leave(plate)` returns the spot that is free again, or `unknown`.
cls: Lot
op: Lot(int small, int medium, int large)
op: String enter(String plate, String kind)
op: String leave(String plate)
test: Lot(1, 1, 1); enter("a", "bike"); enter("b", "bike"); enter("c", "car"); enter("d", "truck") => ["S1", "M1", "L1", "full"]
test: Lot(0, 2, 0); enter("a", "car"); enter("b", "car"); leave("a"); enter("c", "bike"); enter("d", "truck") => ["M1", "M2", "M1", "M1", "full"]
test: Lot(2, 0, 0); enter("a", "bike"); enter("a", "bike"); leave("x"); leave("a"); enter("b", "bike") => ["S1", "already inside", "unknown", "S1", "S1"]
hint: Three TreeSets with the free numbers, for sizes 0, 1 and 2. pollFirst() gives the lowest and takes it out.
hint: A map from plate to its spot. The spot must know its size, so that you can put it back.
hint: Start at the size of the vehicle and go up until a set isn't empty.
after: With a sorted set for each size, finding a spot takes O(log n) and not a walk over all spots.
java:
class Lot {
  record Spot(int size, int number) {
    String name() { return "SML".charAt(size) + "" + number; }
  }
  private final List<TreeSet<Integer>> free = new ArrayList<>();
  private final Map<String, Spot> inside = new HashMap<>();
  Lot(int small, int medium, int large) {
    for (int count : new int[] { small, medium, large }) {
      TreeSet<Integer> set = new TreeSet<>();
      for (int i = 1; i <= count; i++) set.add(i);
      free.add(set);
    }
  }
  String enter(String plate, String kind) {
    if (inside.containsKey(plate)) return "already inside";
    int from = kind.equals("bike") ? 0 : kind.equals("car") ? 1 : 2;
    for (int size = from; size < 3; size++) {
      if (free.get(size).isEmpty()) continue;
      Spot s = new Spot(size, free.get(size).pollFirst());
      inside.put(plate, s);
      return s.name();
    }
    return "full";
  }
  String leave(String plate) {
    Spot s = inside.remove(plate);
    if (s == null) return "unknown";
    free.get(s.size()).add(s.number());
    return s.name();
  }
}
```

## What they ask next

- **Two entrances at the same moment.** Two cars could get the same spot. “Look and take” has to be one step: one lock around `enter`, or better one lock per size. More on this in the [next chapter](booking.html).
- **Electric cars.** A spot has features (charger, wide, near the lift), and `fits` checks them. No new classes for each mix.
- **A display with the free places.** Don't count each time. Keep a number per size, and tell the displays when it changes (observer).
- **The ticket is lost.** Look for the plate, or a fixed price. Ask what they want.
- **Ten parking lots in one app.** Now it is a high-level question: a service, a database, and the barrier must also open when the network is down.

```quiz The owner wants: “On Sundays bikes are free.” Where does this go?
* In a `Pricing` class | Exactly for such wishes the price is separate. The rest doesn't change.
- In `ParkingLot.leave()` with an `if` | The next wish needs the next `if`, and soon nobody can read this method.
- In a new class `SundayBike extends Bike` | A bike doesn't turn into another object on Sundays.
```

?* How do you design a parking lot?
I ask about vehicles, spot sizes, floors and prices. Classes: ParkingLot, Floor, Spot, Ticket. The spot knows if something fits, the ticket remembers spot and start. Choosing a spot and the price are interfaces, because they change most. For quick searching I keep the free spots in one sorted set for each size.

?* Which patterns do you use in it?
Strategy for the price and for the search. Perhaps observer for the displays and a factory for the tickets. I don't use a singleton for the lot: I create it once and pass it on, so tests stay easy.

? Vehicle as an enum or as a class hierarchy?
An enum if they differ only in values such as size and price. Classes if they behave differently. I start with the enum and say when I would change it.

? How do you find a free spot quickly?
One sorted set or a queue of free spots for each size. Taking and giving back is then O(log n) or O(1). A walk over all spots is fine for 100, but not for 10,000.

?+ Two cars take the last spot at the same time. What happens?
Without protection both see it as free. Checking and taking must be one step, with a lock or an atomic operation such as `pollFirst` on a thread-safe set. With a database: an update with a condition, and only one of them changes a row.

?+ How would you test it?
Small lots with one or two spots: full, larger spot taken, given back and used again, unknown ticket. For the price the edges 60 and 61 minutes. The time comes from outside, so tests need not wait.

@chapter equality | Equality and immutability | equals, hashCode, and objects that never change
Two ₹10 coins are not the same coin, but they are worth the same. By default Java asks “is it the same coin?”. If you want “is it worth the same?”, you must write `equals`.
And whenever you write `equals`, you must write `hashCode` too. Here is what happens when you forget:
```java Lost in the set
import java.util.*;
class Seat {
    final int row, no;
    Seat(int row, int no) { this.row = row; this.no = no; }
    @Override public boolean equals(Object o) {
        return o instanceof Seat s && row == s.row && no == s.no;
    }
    // hashCode is missing
}
class GoodSeat extends Seat {
    GoodSeat(int row, int no) { super(row, no); }
    @Override public int hashCode() { return Objects.hash(row, no); }
}
---
Set<Seat> bad = new HashSet<>(List.of(new Seat(1, 2)));
System.out.println(new Seat(1, 2).equals(new Seat(1, 2)));
System.out.println(bad.contains(new Seat(1, 2)));          // looks on the wrong shelf

Set<Seat> good = new HashSet<>(List.of(new GoodSeat(1, 2)));
System.out.println(good.contains(new GoodSeat(1, 2)));
```
```out
true
false
true
```
A hash set is like a cloakroom with numbered shelves. `hashCode` picks the shelf, then `equals` checks the coats on it. With the wrong shelf number, nobody ever checks your coat.
@topic The contract
- Equal objects **must** have equal hash codes.
- Unequal objects **may** share a hash code. That is a **collision**; it is allowed, only slower.
- `equals` must be the same in both directions, and `x.equals(null)` must be false.
- Use the same fields in both methods, and use fields that do not change.
```java A key that changes gets lost
import java.util.*;
---
List<Integer> key = new ArrayList<>(List.of(1));
Map<List<Integer>, String> map = new HashMap<>();
map.put(key, "found me");
key.add(2);                               // the hash code is different now
System.out.println(map.get(key));
System.out.println(map.size());           // it is still in there, but unreachable
```
```out
null
1
```
@topic Making a class immutable
An immutable object cannot change after it is built. It is safe to share, safe as a map key and safe between threads. The recipe:
1. Make the class `final`, so no child can add changes.
2. Make every field `private final`.
3. Do not write setters.
4. **Copy** lists, arrays and other changeable things on the way in, and never hand out the original.
```java Team.java
import java.util.*;
final class Team {
    private final String name;
    private final List<String> players;
    Team(String name, List<String> players) {
        this.name = name;
        this.players = List.copyOf(players);        // our own copy, and it cannot be changed
    }
    String name()          { return name; }
    List<String> players() { return players; }
    Team with(String player) {                      // “changing” means making a new one
        List<String> more = new ArrayList<>(players);
        more.add(player);
        return new Team(name, more);
    }
}
---
List<String> mine = new ArrayList<>(List.of("Rhea"));
Team t = new Team("Reds", mine);
mine.add("Hacker");
System.out.println(t.players());
System.out.println(t.with("Amit").players() + " " + t.players());
try {
    t.players().add("Hacker");
} catch (UnsupportedOperationException e) {
    System.out.println("Cannot change it");
}
```
```out
[Rhea]
[Rhea, Amit] [Rhea]
Cannot change it
```
@topic Copying objects
A **shallow copy** copies the notes, so both copies share the same inner objects. A **deep copy** copies the inner objects too.
```java Shallow and deep
int[][] a = { {1, 2}, {3, 4} };
int[][] shallow = a.clone();
int[][] deep = new int[a.length][];
for (int i = 0; i < a.length; i++) deep[i] = a[i].clone();
a[0][0] = 99;
System.out.println(shallow[0][0] + " " + deep[0][0]);
```
```out
99 1
```
For your own classes, write a copy constructor such as `new Order(other)`. `Cloneable` is awkward and most teams avoid it.
@can
- Explain why a missing `hashCode` breaks `HashSet`
- Write an immutable class that holds a list, from memory
- Show the difference between a shallow and a deep copy
@qa
?* What is the contract between equals and hashCode?
If two objects are equal, their hash codes must be equal. The reverse is not needed. `hashCode` must also stay the same while the fields used in `equals` do not change.
?* What happens if you override equals but not hashCode?
Equal objects usually get different hash codes, so `HashMap` and `HashSet` look in the wrong bucket. `contains` returns false and duplicates get in.
?* How do you create an immutable class?
Final class, private final fields, no setters, and copies of changeable values on the way in and out. Or use a record, but remember to copy lists in its constructor.
?* Can a mutable object be a HashMap key?
Java allows it, but if a field used in `hashCode` changes, the entry cannot be found any more. Use immutable keys: String, Integer, records, enums.
? What is the difference between shallow copy and deep copy?
A shallow copy shares the inner objects with the original. A deep copy also copies them, so changes on one side never show on the other.
? If two objects have the same hashCode, are they equal?
Not always. `"Aa"` and `"BB"` both have 2112. Equal hash codes only mean that `equals` must be checked.
? What does the default toString print?
The class name, `@`, and the identity hash code in hexadecimal, like `Seat@1b6d3586`. Override it so that logs are readable.
? instanceof or getClass() inside equals?
`instanceof` accepts subclasses, `getClass()` wants exactly the same class. With `instanceof`, make the class or the method final, or a child that adds fields can break the “same in both directions” rule.

= If you have played ten card games, you learn the eleventh in five minutes, because you know: there are cards, players, turns and a way to win. Interview tasks repeat in the same way. For each of these, remember the **one idea** that carries it.

## The idea behind each task

| Task | The main idea | What they like to ask next |
|---|---|---|
| Elevator | a set of stops for each direction | several elevators: who goes? |
| Splitwise | one balance per person, not each debt | as few payments as possible |
| Vending machine, ATM | states, and a chain for the notes | nothing left, power cut |
| Tic-tac-toe, chess | board, pieces, rules apart | undo, a larger board |
| Snakes and ladders | a map “from field → to field” | several dice, more players |
| Logger | levels and several outputs | don't slow down the program |
| Rate limiter | tokens per user | many servers |
| Cache (LRU) | map plus linked list | expiry, several threads |
| Notifications | kinds × channels, joined freely | repeat, user settings |
| File system | composite: file and folder | rights, search |

The LRU cache is in the [Coding Problems guide](../coding-field-guide/design.html), rate limits across servers in the [Redis guide](../redis-field-guide/patterns.html), and a vending machine, an ATM and folders you have already written in the last chapters.

## Elevator

People press buttons in any order. A lift that goes to each floor in the order of the buttons drives up and down like mad. A real one goes **up as long as somebody wants to go up**, then down. In books this is called SCAN or the elevator algorithm.

```sys Who decides which lift comes is an interface, because this changes. | A Building has a Dispatcher and Elevators. The Dispatcher is an interface with pick. An Elevator has floor, direction and stops.
b 0,0 class Building | elevators | call(floor, dir)
e 1,0 class Elevator | floor, direction, stops | addStop(floor), step()
d 0,1 iface Dispatcher | | pick(elevators, call)
n 1,1 class NearestFirst | | pick(elevators, call)
b owns e
b uses d
n implements d
```

```problem lift | In which order does it stop? | medium
The lift is at `start` and goes in direction `up` or `down`. Return the order of the stops. First all in its direction, then turn once and take the rest. If it already stands on a wanted floor, that floor comes first. Each floor only once.
fn: List<Integer> stops(int start, String direction, int[] wanted)
test: 5, "up", [3, 8, 6, 1] => [6, 8, 3, 1]
test: 5, "down", [3, 8, 6, 1] => [3, 1, 6, 8]
test: 2, "up", [2, 2, 1] => [2, 1]
test: 4, "up", [] => []
hint: A TreeSet sorts and removes doubles.
hint: tailSet(start, true) are the floors from start on upwards. headSet(start, false).descendingSet() those below, from top to bottom.
after: Two sorted sets are the heart of each lift. All else is doors and displays.
java:
List<Integer> stops(int start, String direction, int[] wanted) {
  TreeSet<Integer> all = new TreeSet<>();
  for (int w : wanted) all.add(w);
  List<Integer> out = new ArrayList<>();
  if (direction.equals("up")) {
    for (int f : all) if (f >= start) out.add(f);
    for (int f : all.descendingSet()) if (f < start) out.add(f);
  } else {
    for (int f : all.descendingSet()) if (f <= start) out.add(f);
    for (int f : all) if (f > start) out.add(f);
  }
  return out;
}
```

With several lifts: take one that is already coming your way, otherwise the nearest that stands still. Offices send empty ones to the ground floor in the morning. That is why `Dispatcher` is an interface.

## Splitwise

Four friends on a trip. Rhea pays the hotel, Amit the food. If you store who owes whom for every bill, you drown in lines. Store **one number per person**: what they paid minus what they used. More than zero: gets money. Less: has to pay. The sum of all is always 0.

```problem split | Settle up | hard
Each bill is `payer:amount:person,person,…` and is split equally between the people listed (it always comes out even). Return the payments that settle all, as `from pays to amount`. Always let the person with the largest debt pay the person with the largest credit. If two are equal, take the name that comes first in the alphabet.
fn: List<String> settle(List<String> bills)
test: ["rhea:300:rhea,amit,zoya"] => ["amit pays rhea 100", "zoya pays rhea 100"]
test: ["rhea:100:rhea,amit", "amit:100:rhea,amit"] => []
test: ["a:90:a,b,c", "b:60:b,c"] => ["c pays a 60"]
test: ["a:40:b", "c:10:d"] => ["b pays a 40", "d pays c 10"]
hint: First the balances: a TreeMap from name to number. merge(name, amount, Integer::sum).
hint: Then repeat: find the smallest and the largest balance. Both 0? Done.
hint: The payment is the smaller of the two amounts. After it, at least one of them is at 0.
after: With n people there are at most n − 1 payments. The true minimum is a hard puzzle, but this way is good and quick. Say that in the interview.
java:
List<String> settle(List<String> bills) {
  Map<String, Integer> balance = new TreeMap<>();
  for (String bill : bills) {
    String[] p = bill.split(":"), people = p[2].split(",");
    int amount = Integer.parseInt(p[1]);
    balance.merge(p[0], amount, Integer::sum);
    for (String who : people) balance.merge(who, -amount / people.length, Integer::sum);
  }
  List<String> out = new ArrayList<>();
  while (true) {
    String low = null, high = null;
    for (String n : balance.keySet()) {
      if (low == null || balance.get(n) < balance.get(low)) low = n;
      if (high == null || balance.get(n) > balance.get(high)) high = n;
    }
    if (low == null || balance.get(high) == 0) return out;
    int sum = Math.min(-balance.get(low), balance.get(high));
    out.add(low + " pays " + high + " " + sum);
    balance.merge(low, sum, Integer::sum);
    balance.merge(high, -sum, Integer::sum);
  }
}
```

The ways to split (equal, exact amounts, percent) are strategies: an interface `Split` with three classes. Calculate in the smallest unit (paise) and decide who gets the odd paisa when 100 is split by 3.

## Tic-tac-toe

Everybody looks at all rows after each move. The nice idea: **count along**. One number per row, column and diagonal. X adds 1, O takes 1 away. If a number reaches n or −n, somebody has won. So each move is O(1), however large the board is.

```problem ttt | Win in O(1) | medium
Finish the game for an n × n board. `move(row, col, player)` with player 1 or 2 returns 0 if nobody has won yet, otherwise the number of the winner. All moves are allowed ones. Don't walk over the board.
cls: Game
op: Game(int n)
op: int move(int row, int col, int player)
test: Game(3); move(0, 0, 1); move(1, 1, 2); move(0, 1, 1); move(2, 2, 2); move(0, 2, 1) => [0, 0, 0, 0, 1]
test: Game(2); move(0, 1, 2); move(0, 0, 1); move(1, 0, 2) => [0, 0, 2]
test: Game(3); move(0, 0, 1); move(1, 1, 1); move(2, 2, 1) => [0, 0, 1]
test: Game(1); move(0, 0, 2) => [2]
hint: int[] rows, int[] cols, and two single numbers for the diagonals.
hint: The second diagonal: row + col == n - 1.
after: In the interview, still keep board, rules and game apart. This counter is a good WinRule.
java:
class Game {
  private final int n;
  private final int[] rows, cols;
  private int down = 0, up = 0;
  Game(int n) { this.n = n; rows = new int[n]; cols = new int[n]; }
  int move(int row, int col, int player) {
    int v = player == 1 ? 1 : -1;
    rows[row] += v;
    cols[col] += v;
    if (row == col) down += v;
    if (row + col == n - 1) up += v;
    int goal = v * n;
    return rows[row] == goal || cols[col] == goal || down == goal || up == goal ? player : 0;
  }
}
```

## Notifications: kinds times channels

There are kinds (order sent, password changed) and channels (email, SMS, push). A class for each mix, such as `OrderSentSms`, gives kinds **times** channels. Keep the two apart and join them: kinds **plus** channels. This is the **bridge** pattern. In front of it: what does this user want to receive, and is it night?

## Logger

Levels, several outputs (screen, file, network), a format. Each output is an interface `Sink`. The special thing: logging must **never** slow down or crash the program. So write into a queue in memory, and one thread empties it. If the queue is full, throw away `DEBUG` first, and count what you have thrown away.

```sort core | Which idea carries the task?
Snakes and ladders => A map from field to field | Snakes and ladders are the same thing: jump from here to there.
A chess piece that knows its moves => One class for each piece | They really behave differently, so inheritance or an interface fits here.
“Tell all followers when the price falls” => Observer | They sign up and are told.
A meeting room calendar => Compare the time spans | Two overlap if each begins before the other ends.
A quiz with choice, text and number questions => One class for each piece | Each kind checks its answer in its own way.
```

```quiz In a chess program, where does the check belong that a move doesn't leave your own king in check?
- In each piece | Then the same check would stand in six classes.
* In the game or its rules, because it needs the whole board | A piece knows only how it moves. Who is attacked depends on all pieces.
- In the user interface | Then another interface could allow wrong moves.
```

?* How do you design an elevator system?
Each lift has a floor, a direction and two sorted sets of stops. It goes in its direction as long as there are stops, then turns. A dispatcher chooses the lift for a call, as an interface: nearest first, or by load. The buttons only create requests.

?* How do you design Splitwise?
Users, groups, expenses, and splits as a strategy: equal, exact, percent. For each person I keep one balance. To settle, the largest debtor pays the largest creditor until all are at 0. Amounts are whole paise, and rounding is fixed by a rule.

? How do you design a chess game?
Board, pieces, players, game. Each kind of piece knows its possible moves. The game knows whose turn it is and rules that need the whole board, such as check and castling. Moves are objects, so undo and a list of the game are easy.

? How do you design a logger?
Levels, a format, and outputs as an interface. Writing goes through a queue to one thread, so the program isn't slowed down. If the queue is full, less important messages are dropped and counted.

? How do you check if two bookings of a room overlap?
`a.start < b.end && b.start < a.end`. With many bookings I keep them sorted by start in a TreeMap and only look at the neighbours.

? What is the bridge pattern?
Two things that grow independently, such as kinds of messages and channels, become two families that are joined by a link. So you need m + n classes and not m × n.

?+ Your elevator never comes to the top floor, because at the bottom somebody always presses. How do you prevent that?
With going in one direction until the end it can't happen: after turning, everyone gets their turn. With “always the nearest first” it can, and then I would add the waiting time to the choice.

?+ How many of these tasks should I practise?
Five are enough if you do them properly: parking lot, booking, elevator, Splitwise and one game. Write each from an empty page with a clock. The ideas repeat in all others.

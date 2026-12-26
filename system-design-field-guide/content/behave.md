= A traffic light knows by itself what comes after yellow. A waiter writes your wish on a slip, and the kitchen cooks it later. A complaint goes to the shop assistant, then to the manager, then to the head office, until somebody can decide. Three patterns, all from everyday life.

## State: the light knows what comes next

An order can be new, paid, sent or cancelled. In each state other things are allowed. With `if (paid && !sent && !cancelled)` everywhere, sooner or later one combination is forgotten.

First draw the states and the ways between them. If there is no arrow, it isn't allowed.

@demo machine

For simple cases a table of allowed steps is enough:

```java All allowed steps in one place
enum Status {
  NEW, PAID, SENT, DONE, CANCELLED;
  boolean canGoTo(Status next) {
    return switch (this) {
      case NEW -> next == PAID || next == CANCELLED;
      case PAID -> next == SENT || next == CANCELLED;
      case SENT -> next == DONE;
      default -> false;
    };
  }
}

void main() {
  System.out.println(Status.NEW.canGoTo(Status.PAID));
  System.out.println(Status.SENT.canGoTo(Status.CANCELLED));
  System.out.println(Status.DONE.canGoTo(Status.NEW));
}
===
true
false
false
```

If each state also **behaves** differently, make a class of each one. That is the **state pattern**: the object passes on the call to its present state, and the state decides what comes next.

```problem vend | A vending machine with states | hard
A tea costs 20. `coin(value)` adds money and returns `credit N`. `press()` gives `tea, back N` if there is enough, otherwise `need N` more. If the machine is empty, `coin` and `press` return `sold out`. `cancel()` returns `back N` and forgets the credit. `Machine(n)` begins with n teas.
cls: Machine
op: Machine(int teas)
op: String coin(int value)
op: String press()
op: String cancel()
test: Machine(1); press(); coin(10); press(); coin(20); press(); coin(5) => ["need 20", "credit 10", "need 10", "credit 30", "tea, back 10", "sold out"]
test: Machine(2); coin(50); cancel(); cancel(); coin(20); press(); press() => ["credit 50", "back 50", "back 0", "credit 20", "tea, back 0", "need 20"]
test: Machine(0); coin(10); press(); cancel() => ["sold out", "sold out", "back 0"]
hint: Write interface State { String coin(Machine m, int v); String press(Machine m); } with two classes: Ready and SoldOut.
hint: The machine has a field state. After the last tea: state = new SoldOut().
hint: It also works with ifs. Try the states, and then think of a third state such as “in repair”.
after: A new state is a new class. None of the old ones has to be touched.
java:
interface State { String coin(Machine m, int v); String press(Machine m); }

class Ready implements State {
  public String coin(Machine m, int v) { m.credit += v; return "credit " + m.credit; }
  public String press(Machine m) {
    if (m.credit < 20) return "need " + (20 - m.credit);
    int back = m.credit - 20;
    m.credit = 0;
    m.teas--;
    if (m.teas == 0) m.state = new SoldOut();
    return "tea, back " + back;
  }
}
class SoldOut implements State {
  public String coin(Machine m, int v) { return "sold out"; }
  public String press(Machine m) { return "sold out"; }
}

class Machine {
  int teas, credit = 0;
  State state;
  Machine(int teas) {
    this.teas = teas;
    state = teas > 0 ? new Ready() : new SoldOut();
  }
  String coin(int value) { return state.coin(this, value); }
  String press() { return state.press(this); }
  String cancel() { int b = credit; credit = 0; return "back " + b; }
}
```

## Command: a wish on a slip of paper

If a wish is an **object**, you can do more with it than call it: put it in a queue, write it down, repeat it, and take it back. Undo in an editor works like this. Each command knows how to do it and how to undo it.

```problem undo | An editor with undo and redo | hard
Finish `Editor`. `type(text)` adds text at the end. `erase(n)` removes the last n characters (or all, if there are fewer). `undo()` takes back the last action, `redo()` does it again. Both do nothing if there is nothing to do. After a new action, redo is no longer possible. `text()` returns the text.
cls: Editor
op: Editor()
op: void type(String s)
op: void erase(int n)
op: void undo()
op: void redo()
op: String text()
test: Editor(); type("tea"); type(" time"); undo(); text(); redo(); text() => ["tea", "tea time"]
test: Editor(); type("hello"); erase(3); text(); undo(); text() => ["he", "hello"]
test: Editor(); type("a"); undo(); type("b"); redo(); text() => ["b"]
test: Editor(); undo(); redo(); text(); type("x"); erase(5); undo(); text() => ["", "x"]
hint: record Command(Runnable run, Runnable undo) is enough for a command. Two stacks: done and undone.
hint: Erase has to remember what it removed, so that it can bring it back.
hint: A new action clears the stack for redo.
after: The slip of paper remembers all it needs to take itself back. The same idea is behind job queues and database logs.
java:
record Command(Runnable run, Runnable undo) {}

class Editor {
  private String text = "";
  private final Deque<Command> done = new ArrayDeque<>(), undone = new ArrayDeque<>();
  Editor() {}
  private void act(Command c) { c.run().run(); done.push(c); undone.clear(); }
  void type(String s) {
    act(new Command(() -> text = text + s,
                    () -> text = text.substring(0, text.length() - s.length())));
  }
  void erase(int n) {
    int cut = Math.max(0, text.length() - n);
    String gone = text.substring(cut);
    act(new Command(() -> text = text.substring(0, cut),
                    () -> text = text + gone));
  }
  void undo() {
    if (done.isEmpty()) return;
    Command c = done.pop();
    c.undo().run();
    undone.push(c);
  }
  void redo() {
    if (undone.isEmpty()) return;
    Command c = undone.pop();
    c.run().run();
    done.push(c);
  }
  String text() { return text; }
}
```

## Chain of responsibility: pass it on

A request goes along a row of handlers. Each one can deal with it, change it, or pass it on. You know this from web servers: check the login, then the limits, then the input, then the real work. The order can be changed, and a new check is a new link in the chain.

```java Who may allow this expense?
record Approver(String name, int limit, Approver next) {
  String approve(int amount) {
    if (amount <= limit) return name + " says yes to " + amount;
    return next == null ? "nobody may allow " + amount : next.approve(amount);
  }
}

void main() {
  Approver boss = new Approver("director", 100000, null);
  Approver chain = new Approver("team lead", 5000, new Approver("manager", 20000, boss));
  for (int amount : new int[] { 900, 15000, 60000, 500000 }) System.out.println(chain.approve(amount));
}
===
team lead says yes to 900
manager says yes to 15000
director says yes to 60000
nobody may allow 500000
```

The first one says nothing about who comes after it. A logger with levels (`DEBUG`, `INFO`, `ERROR`) and an ATM that pays out in notes of 2000, 500 and 100 are typical interview tasks for this pattern.

```problem atm | An ATM as a chain | medium
The machine has notes of 500, 200 and 100, any number of them. Pay out an amount with the largest notes first. Return for example `1x500 2x200`. Leave out notes that aren't needed. If it can't be paid out exactly, return `not possible`. The same for 0 or less.
fn: String pay(int amount)
test: 900 => "1x500 2x200"
test: 100 => "1x100"
test: 1300 => "2x500 1x200 1x100"
test: 250 => "not possible"
test: 0 => "not possible"
hint: A class Notes(int value, Notes next) takes as many as fit and gives the rest to next.
hint: At the end of the chain the rest must be 0.
after: A new note is one more link. With limited numbers of notes, largest first is no longer always right: a famous follow-up.
java:
class Notes {
  private final int value;
  private final Notes next;
  Notes(int value, Notes next) { this.value = value; this.next = next; }
  boolean pay(int amount, List<String> out) {
    int n = amount / value, rest = amount % value;
    if (n > 0) out.add(n + "x" + value);
    if (rest == 0) return true;
    return next != null && next.pay(rest, out);
  }
}

String pay(int amount) {
  Notes chain = new Notes(500, new Notes(200, new Notes(100, null)));
  List<String> out = new ArrayList<>();
  if (amount <= 0 || !chain.pay(amount, out)) return "not possible";
  return String.join(" ", out);
}
```

## Three more in one sentence each

- **Template method**: the parent fixes the steps, the children fill in some of them. “Open, read, close” is always the same, only “read” differs.
- **Mediator**: planes don't talk to each other, all talk to the tower. A chat room between users is one.
- **Memento**: a photo of the state, to go back later. Simpler than commands if the state is small.

```sort pat2 | Which pattern fits?
A player can stand, run or jump, and in the air you can't jump again => State | What is allowed depends on the state.
Actions are written down, so that they can be repeated tomorrow => Command | The wish is an object that can be stored.
A request goes through login, limits and input checks => Chain of responsibility | Each link checks or passes on.
A saved game that you can load again => Memento | A photo of the state.
Twenty planes and one tower => Mediator | Everybody talks only to the one in the middle.
```

```quiz A light has `on`, `off` and `broken`. The code asks in 14 methods: `if (broken) … else if (on) …`. What helps?
- The strategy pattern | It looks the same, but there the caller chooses the rule. Here the light changes by itself.
* The state pattern: one class for each state | Each one says what it does. A new state doesn't touch the 14 methods.
- A singleton | How many lights there are isn't the question.
```

?* When do you use the state pattern?
When an object behaves differently depending on its state and the same `if` or `switch` comes up in many methods. Each state becomes a class that knows what is allowed and what comes next. For simple cases an enum with allowed steps is enough.

?* How would you build undo and redo?
With commands: each action is an object with `run` and `undo`. Finished ones go on a stack. Undo takes the last one, undoes it and puts it on a second stack for redo. A new action clears the second stack.

?* What is chain of responsibility?
A row of handlers. Each deals with the request or passes it on. The sender doesn't know who will answer. Examples: filters of a web server, log levels, approvals.

? What else is the command pattern good for?
Queues, schedules, logs, macros, repeating after a failure. Everywhere a wish is stored and carried out later or somewhere else.

? What is a state machine, and how do you store it in a database?
A list of states and the allowed ways between them. In the table there is a column with the state. The change says from where to where: `UPDATE … SET status = 'SENT' WHERE id = 7 AND status = 'PAID'`. If no row was changed, somebody else was quicker.

? Template method or strategy?
Template method uses inheritance: the steps are fixed in the parent. Strategy uses composition: the changing part comes in from outside, also while running. Strategy is looser and easier to test.

?+ Your chain has 15 links, and a request gets lost. How do you find it?
Let each link write what it decided, together with the id of the request. And there should be a clear end of the chain that says “nobody was responsible” instead of being silent.

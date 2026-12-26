= You are in another country with your charger. The plug doesn't fit: you take an **adapter**. In a hotel you don't call kitchen, cleaning and taxi yourself: you call the **reception**. And a gift gets paper, then a ribbon, then a card, and it is still a gift. Many patterns are things that you have known for a long time.

A pattern is a proven answer to a problem that comes again and again. Learn the **problem** first. The name is only for talking about it. Strategy, builder, singleton and observer are in the [Java guide](../java-field-guide/design.html) with tasks. Here come the others that you need for designs.

## Which one is it?

| Problem | Pattern |
|---|---|
| Which class should be created? That depends. | **Factory** |
| A foreign class has the wrong shape | **Adapter** |
| Ten calls to do one thing | **Facade** |
| Add extras freely, in any combination | **Decorator** |
| Something should happen before the real object is reached | **Proxy** |
| A thing can contain things of the same kind | **Composite** |

## Factory: who decides which class?

If `new Email()`, `new Sms()`, `new Push()` stand in many places, each new kind needs many changes. A factory puts the decision into one place.

```java One place that knows all kinds
interface Notice { String send(String text); }
record Email(String to) implements Notice { public String send(String t) { return "email to " + to + ": " + t; } }
record Sms(String to) implements Notice { public String send(String t) { return "sms to " + to + ": " + t; } }

class Notices {
  private final Map<String, Function<String, Notice>> kinds = new HashMap<>();
  void register(String kind, Function<String, Notice> maker) { kinds.put(kind, maker); }
  Notice create(String kind, String to) {
    Function<String, Notice> maker = kinds.get(kind);
    if (maker == null) throw new IllegalArgumentException("unknown kind: " + kind);
    return maker.apply(to);
  }
}

void main() {
  Notices notices = new Notices();
  notices.register("email", to -> new Email(to));
  notices.register("sms", to -> new Sms(to));
  System.out.println(notices.create("sms", "Rhea").send("Your table is ready"));
}
===
sms to Rhea: Your table is ready
```

A new kind registers itself, and the factory stays as it is. An **abstract factory** is a factory for whole families that must fit together, for example all buttons and windows in “dark” or in “light”.

## Adapter: make the foreign thing fit

Your code wants `pay(rupees)`. The provider has `charge(paise, currency)`. Write a small class in between, and only this class knows the provider.

```java The provider can be changed later
interface Payment { boolean pay(int rupees); }

class FastPay {                                    // foreign, we can't change it
  int charge(long paise, String currency) { return paise > 0 && currency.equals("INR") ? 200 : 400; }
}

class FastPayAdapter implements Payment {
  private final FastPay api = new FastPay();
  public boolean pay(int rupees) { return api.charge(rupees * 100L, "INR") == 200; }
}

void main() {
  Payment p = new FastPayAdapter();
  System.out.println(p.pay(250) + " " + p.pay(0));
}
===
true false
```

## Facade: one door for many rooms

`orderService.place(cart)` inside checks the stock, takes the money, writes the order and sends an email. The caller sees one method. Difference to the adapter: an adapter changes the **shape** of one thing, a facade makes **many** things simple.

## Decorator: wrap it

A coffee costs 50, milk adds 10, cream adds 20. Subclasses such as `CoffeeWithMilkAndCream` would never end. Instead, each extra wraps what is already there, and has the same shape itself.

@demo wrap

```problem deco | Wrap the price | medium
Finish the design. A `Drink` has `price()` and `name()`. `Coffee` costs 50. `Milk` and `Cream` wrap another drink and add 10 and 20, and `+milk` or `+cream` to the name. `order` gets the extras in order and returns for example `coffee+milk 60`.
fn: String order(List<String> extras)
test: [] => "coffee 50"
test: ["milk"] => "coffee+milk 60"
test: ["milk", "cream", "milk"] => "coffee+milk+cream+milk 90"
hint: Milk gets the inner drink in its constructor and implements Drink itself.
hint: price() of Milk is inner.price() + 10.
after: Each extra is one small class, and all combinations work. BufferedReader around a FileReader is the same idea.
start:
interface Drink { int price(); String name(); }

class Coffee implements Drink {
  public int price() { return 50; }
  public String name() { return "coffee"; }
}
// class Milk …
// class Cream …

String order(List<String> extras) {
  Drink d = new Coffee();
  return d.name() + " " + d.price();
}
java:
interface Drink { int price(); String name(); }

class Coffee implements Drink {
  public int price() { return 50; }
  public String name() { return "coffee"; }
}
class Milk implements Drink {
  private final Drink inner;
  Milk(Drink inner) { this.inner = inner; }
  public int price() { return inner.price() + 10; }
  public String name() { return inner.name() + "+milk"; }
}
class Cream implements Drink {
  private final Drink inner;
  Cream(Drink inner) { this.inner = inner; }
  public int price() { return inner.price() + 20; }
  public String name() { return inner.name() + "+cream"; }
}

String order(List<String> extras) {
  Drink d = new Coffee();
  for (String e : extras) d = e.equals("milk") ? new Milk(d) : new Cream(d);
  return d.name() + " " + d.price();
}
```

## Proxy: somebody at the door

A proxy has the same shape as the real object and stands in front of it. It can check permissions, load a large picture only when it is shown, remember results, or call another machine. The code looks nearly the same as a decorator. The **intention** is different: a decorator adds something that you chose, a proxy controls the access, and often you don't even know that it is there.

## Composite: a box in a box

A folder contains files and folders. A menu contains dishes and smaller menus. If the single thing and the group have the **same interface**, the caller needn't care which one it holds.

```sys Composite: the group is itself a node, so the tree can grow as deep as you like. | Node is an interface with size. File and Folder implement it. A Folder owns many Nodes.
n 0,0 iface Node | | size()
f 1,0 class File | bytes | size()
d 1,1 class Folder | children | size(), add(node)
f implements n
d implements n : and holds many
```

```problem tree | How large is the folder? | medium
Build it as a composite. A path such as `a/b/x.txt:30` means a file of 30 bytes in the folder `b` in the folder `a`. Return the size of the folder with the given name path (such as `a` or `a/b`), with everything in it. If there is no such folder, return -1.
fn: int size(List<String> files, String folder)
test: ["a/x.txt:10", "a/b/y.txt:30", "c/z.txt:5"], "a" => 40
test: ["a/x.txt:10", "a/b/y.txt:30", "c/z.txt:5"], "a/b" => 30
test: ["a/x.txt:10"], "q" => -1
test: ["a/b/c/d.txt:7"], "a" => 7
hint: interface Node { int size(); }. A Folder has a Map<String, Node> of children.
hint: Walk along the parts of the path. For each folder: take it if it exists, otherwise make it.
hint: size() of a folder adds up the size() of all children. It doesn't matter if they are files or folders.
after: The folder asks its children, and they ask theirs. Nobody needs to know how deep the tree is.
java:
interface Node { int size(); }
class FileNode implements Node {
  private final int bytes;
  FileNode(int bytes) { this.bytes = bytes; }
  public int size() { return bytes; }
}
class Folder implements Node {
  final Map<String, Node> children = new HashMap<>();
  public int size() {
    int sum = 0;
    for (Node n : children.values()) sum += n.size();
    return sum;
  }
}

int size(List<String> files, String folder) {
  Folder root = new Folder();
  for (String f : files) {
    String[] p = f.split(":"), path = p[0].split("/");
    Folder at = root;
    for (int i = 0; i < path.length - 1; i++) {
      if (!at.children.containsKey(path[i])) at.children.put(path[i], new Folder());
      at = (Folder) at.children.get(path[i]);
    }
    at.children.put(path[path.length - 1], new FileNode(Integer.parseInt(p[1])));
  }
  Node at = root;
  for (String part : folder.split("/")) {
    if (!(at instanceof Folder)) return -1;
    at = ((Folder) at).children.get(part);
    if (at == null) return -1;
  }
  return at instanceof Folder ? at.size() : -1;
}
```

```sort pat1 | Which pattern is it?
A class translates your `save(order)` into calls of an old library => Adapter | It changes the shape of one foreign thing.
Encrypt and compress a stream, in any combination => Decorator | Extras around something that has the same shape.
Only managers may call `delete()`. A stand-in checks it before => Proxy | It controls the access.
A company consists of departments with departments and people => Composite | The part and the group look the same.
`movieNight()` switches on TV, sound and light => Facade | One simple call for many devices.
From a file ending `.pdf` or `.png` the right reader is made => Factory | The decision about the class is in one place.
```

! Don't collect patterns. “We have a factory, a facade and four decorators” is no quality. If a simple `if` in one place does the job, the `if` wins.

?* Which design patterns do you know?
I name them by problem. Creating: factory, builder, singleton. Structure: adapter, facade, decorator, proxy, composite. Behaviour: strategy, state, command, observer, chain of responsibility. Then I explain one that I have used, with the problem first.

?* What is the difference between adapter, facade and decorator?
An adapter gives a foreign class the shape I need. A facade gives many classes one simple door. A decorator keeps the shape and adds something.

?* When do you use a factory?
When the class to create depends on data, such as the kind of vehicle or message, and I don't want this decision in many places. New kinds are then added in one place.

? What is the difference between a decorator and a proxy?
Both wrap an object with the same interface. A decorator adds behaviour, chosen by the caller, and can be stacked. A proxy controls access: permission, loading later, caching, a remote call.

? What is the composite pattern?
Single things and groups share one interface, so trees can be handled like one thing. Examples: folders, menus, organisation charts, parts of a user interface.

? Factory method or abstract factory?
A factory method makes one kind of object, and the choice is in one method. An abstract factory makes a family of objects that fit together, such as all controls of one design.

?+ Isn't an adapter just extra code?
A few lines that keep the foreign API out of the rest. If the provider changes or is replaced, I change one class, and in tests I can put in something simple.

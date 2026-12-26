= Your friend's phone is off. You still write “I'm at the station”. Somebody has to keep the message until the phone wakes up, deliver it exactly once, in the right order, and tell you that it has arrived. A chat is a postman with a very good memory.

## Needs and numbers

- Messages between two people, and in groups of up to 500.
- Ticks: sent, delivered, read.
- Phones that are off get everything later.
- We leave out: calls, payments, bots.

What matters most: **no message is lost**, and within one conversation the order is right. A delay of a second is fine.

Take 500 million users a day with 40 messages each: 20 billion a day, about 230,000 per second, and perhaps 500,000 at busy times. At the same time, up to 100 million phones may hold an open line.

```guess conn | 100 million open connections. One server holds 100,000 of them. How many servers do you need, only for the lines?
answer: 1000
unit: servers
within: 1.6
hint: 100,000,000 ÷ 100,000
after: 1,000, and some in reserve, because when servers restart, their phones move to the others. So holding lines is a job of its own, apart from the rest.
```

## The drawing

```sys Gateways only hold lines. The chat service decides. The session table knows who is on which gateway. | Phone A has an open line to gateway 1. It passes the message to the chat service, which stores it, looks up where B is connected, and sends it to gateway 2, which delivers it to phone B. If B is offline, a push service wakes the phone.
a 0,0 client Rhea's phone
g1 1,0 edge Gateway 1 / holds lines
c 2,0 app Chat service
m 3,0 store Messages / by conversation
s 3,1 store Sessions / who is where
g2 1,1 edge Gateway 2 / holds lines
b 0,1 client Amit's phone
p 1,2 out Push service / wakes phones
a <> g1 : WebSocket
g1 > c
c > m : store
c > s
c ~> g2 : deliver
g2 <> b : WebSocket
c ~> p : if offline
```

Why WebSocket? Both sides speak at any time. The other ways are compared in the chapter [How the parts talk](talk.html).

## One message, step by step

```seq First store, then say “sent”. Only then deliver. | Rhea's phone sends a message with its own id. The chat service stores it and answers with number 118. That is one tick. Then it goes to Amit's phone, which confirms. Rhea gets the second tick.
who: Rhea | Chat | Store | Amit
Rhea > Chat : "Hi", id r-77
Chat > Store : save as no. 118
Store ~> Chat : ok
Chat ~> Rhea : ✓ sent (118)
Chat > Amit : no. 118: "Hi"
Amit ~> Chat : got up to 118
Chat ~> Rhea : ✓✓ delivered
note: Amit opens the chat: “read up to 118” takes the same way back
```

Three small ideas do the work here:

**1. The phone makes an id.** (`r-77`) If the answer is lost, the phone sends again with the same id. The server sees: I already have it. So sending again does no harm.

**2. Each conversation counts for itself.** 117, 118, 119. The number gives the order. The clocks of phones are wrong too often. As one conversation lies on one shard, counting is easy.

**3. “I have everything up to 118.”** One number per user and conversation, and not a tick for each message. Is a phone back after two days? It says “I have up to 118”, and gets the rest.

@demo order

```problem inbox | What is missing? | medium
A phone receives messages as `number:text`, sometimes twice, sometimes in the wrong order. It may only show messages without a gap. Write `Inbox`. `receive(message)` returns the texts that can be shown **now**, in the right order. The first number is 1.
cls: Inbox
op: Inbox()
op: List<String> receive(String message)
test: Inbox(); receive("1:hi"); receive("2:tea?") => [["hi"], ["tea?"]]
test: Inbox(); receive("2:tea?"); receive("3:now"); receive("1:hi") => [[], [], ["hi", "tea?", "now"]]
test: Inbox(); receive("1:hi"); receive("1:hi"); receive("3:x"); receive("3:x"); receive("2:y") => [["hi"], [], [], [], ["y", "x"]]
hint: Keep the next expected number, and a map with messages that came too early.
hint: After each message: as long as the next number is in the map, take it out and show it.
after: The same trick puts packets in order in TCP. A real phone would ask for the missing number after a moment.
java:
class Inbox {
  private int next = 1;
  private final Map<Integer, String> early = new HashMap<>();
  Inbox() {}
  List<String> receive(String message) {
    String[] p = message.split(":");
    int number = Integer.parseInt(p[0]);
    List<String> show = new ArrayList<>();
    if (number >= next) early.put(number, p[1]);
    while (early.containsKey(next)) {
      show.add(early.remove(next));
      next++;
    }
    return show;
  }
}
```

## Where do 20 billion messages a day lie?

Nearly only writing, and reading always the same: “the last 50 of this conversation”. This is made for a **wide-column store** such as Cassandra: the conversation is the shard key, and inside it is sorted by number. Pictures go to object storage, and the message only has the address.

## Groups

A message to 500 people: store it **once**, and deliver it 500 times. Each member has their own “read up to”. For huge channels with a million readers you turn it around: nobody gets it delivered, the phone asks when the channel is opened. It is the same choice as with the [news feed](feed.html).

## Who is online?

The phone sends a sign of life every 30 seconds. If none comes for 60 seconds: offline. The trap is in telling others: if somebody with 500 contacts goes through a tunnel, that would be 500 messages each time. So only tell those who have the chat open right now, and wait a little before you say “offline”.

## Can the server read along?

With **end-to-end encryption**, no. Each phone has a secret key that it never gives away. The server only carries locked boxes. This costs functions: the server can't search, and a new phone doesn't simply get the old messages. Say this, and ask if it is wanted.

```quiz The chat service says “sent” to Rhea, and only then stores the message. What can go wrong?
- Nothing, storing takes only 5 ms | With 200,000 messages per second, something is always in between.
- Amit gets it twice | No, it never reaches Amit at all.
* It crashes in between. Rhea sees the tick, and the message is gone | Therefore: first store it safely, then confirm. This order is always right.
```

?* How do you design a chat like WhatsApp?
Phones hold a WebSocket to a gateway. The chat service stores each message under its conversation with a running number, confirms, and delivers through the gateway where the receiver is connected. If the phone is off, a push message wakes it, and it fetches everything after its last number.

?* How do you make sure that no message is lost or doubled?
The phone gives each message an id and sends it again until the server confirms. The server stores first and then confirms, and it recognises the id. The receiver confirms with “I have up to number n”.

?* How do you keep the order?
One running number per conversation, given by the server. The phone sorts by it and sees gaps. Times from phones are no good, because their clocks differ.

? How does the server find the phone of the receiver?
A quick table stores for each user on which gateway they are connected, with an expiry. The gateway updates it when connecting and with each sign of life.

? How do delivered and read ticks work?
One number each per user and conversation: delivered up to, read up to. The phone sends them back, and the sender compares them with the numbers of their messages. In groups you count how many have passed the number.

? Which database do you take for messages?
A wide-column store with the conversation as partition key and the message number as sort key. It writes very quickly, and “the last 50” lie next to each other.

?+ A gateway with 100,000 lines dies. What happens?
The phones notice it and connect again, each after a random pause, to other gateways. Each says which number it has, and gets what is missing. Nothing is lost, because the messages were stored before.

?+ One user has phone and laptop. What changes?
Each device has its own line and its own “I have up to”. The message is delivered to all devices. “Read” counts for the user, as soon as one device reports it.

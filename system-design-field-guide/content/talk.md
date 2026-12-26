= To reach a friend you can **call** (both have the phone in their hand), send a **letter** (you go on with your day), or leave the **line open** all afternoon and speak whenever something happens. Programs have the same three choices.

## Call or letter

| | Synchronous: a call | Asynchronous: a letter |
|---|---|---|
| The sender | waits for the answer | goes on at once |
| If the other side is down | the sender has a problem too | the message waits |
| Good for | “Is this seat free?” | “Send the invoice.” |
| Harder | many calls one behind the other get slow | finding out what happened, and when |

! Calls in a row add up. Five services, each with 100 ms and 99.9% available: together 500 ms and only 99.5%. Ask in parallel if you can, and don't call at all if a letter will do.

```guess chain | A request goes through 10 services one after the other. Each one is available 99.9% of the time. How many **hours** per year is at least one of them down?
answer: 87
unit: hours per year
within: 1.3
hint: 0.999 to the power of 10 is about 0.99. A year has 8,760 hours.
after: About 1% of 8,760 hours, so 87 hours, more than three and a half days. One service alone would be 8.8 hours.
```

## Four languages for calls

| | What it is | Strong | Weak |
|---|---|---|---|
| **REST** over HTTP | Things have addresses, `GET /orders/7` | Everybody knows it, easy to cache and to test | Many round trips, or too much data |
| **GraphQL** | The client says which fields it wants | One trip for a complicated screen | Harder to cache and to limit |
| **gRPC** | Call a function on another machine, in a compact binary form | Quick, strict contract, streams | Not directly from a browser |
| **Messages** | Put it into a queue or topic | Sender and receiver need not be there at the same time | No answer at once |

A common mix: REST to the outside, gRPC or REST between services, messages for everything that may happen later. How to write a good REST API is in the [Node.js guide](../node-field-guide/api.html).

## “Tell me when something happens”

HTTP has one weakness: only the client may start to speak. But a chat or a delivery map has to hear news from the server.

@demo live

| Way | How | Take it for |
|---|---|---|
| **Polling** | Ask every few seconds: “Anything new?” | A status that changes rarely. Simple, but most answers are “no” |
| **Long polling** | Ask, and the server only answers when there is something | When nothing better gets through |
| **Server-sent events** (SSE) | One open answer into which the server keeps writing | News, scores, progress, the words of an AI answer |
| **WebSocket** | One open line, both may speak at any time | Chat, games, working on one document together |
| **Webhook** | The other **server** calls you at an address that you gave it | “The payment went through” from a payment provider |

```sort live | Which way would you take?
A chat with typing signs => WebSocket | Both sides send often and at any time.
Live cricket scores for a million readers => Server-sent events | Only the server speaks.
A payment provider tells your shop that money has arrived => Webhook | Server to server, and it happens rarely.
A report that is ready in about ten minutes => Polling | Asking every 30 seconds is simple and good enough.
Two people draw on the same whiteboard => WebSocket | Small messages in both directions, all the time.
```

! Open lines have a price. A million WebSockets are a million connections that some server must hold. If this server restarts, they all come back at the same moment. Let them wait a random time before they connect again.

## A webhook you can trust

Anybody on the internet can call your address. So:

1. Check the **signature**: the sender signs the text with a secret that only the two of you know.
2. Answer 200 **at once**, and do the work later through a queue. Otherwise the sender thinks it failed.
3. Expect the same event **twice**. Remember its id, and do nothing the second time.

```problem hook | The same webhook twice | easy
Events arrive as `id:amount`. The same id may come again, also much later. Return the sum of all amounts, counting each id only once. Ignore events without a positive amount.
fn: int total(List<String> events)
test: ["e1:100", "e2:50"] => 150
test: ["e1:100", "e2:50", "e1:100", "e1:100"] => 150
test: ["e1:-5", "e2:0", "e3:7"] => 7
test: [] => 0
hint: A HashSet of ids. add() returns false if it was already in there.
after: Doing it twice has the same effect as doing it once. That is called idempotent, and you need it wherever something may be sent again.
java:
int total(List<String> events) {
  Set<String> seen = new HashSet<>();
  int sum = 0;
  for (String e : events) {
    String[] p = e.split(":");
    int amount = Integer.parseInt(p[1]);
    if (amount > 0 && seen.add(p[0])) sum += amount;
  }
  return sum;
}
```

## The contract

An API is a promise. Others build on it, so you can't simply change it. **Adding** a field is fine. **Removing or renaming** one breaks somebody. So write the API down before you write the code, keep old versions alive for a while, and watch who still uses them.

```quiz The order service has to tell the email service to send a confirmation. How?
- With a call, and wait for the answer | Then a slow email service makes ordering slow.
* With a message in a queue | The order must not fail because the email service is asleep. An email five seconds later is fine.
- The email service reads the order database | Now two services depend on the same tables, and neither can change them alone.
```

?* REST, GraphQL or gRPC?
REST for public and simple APIs: known by all, easy to cache. GraphQL when many different screens need different data. gRPC between my own services, when speed and a strict contract matter.

?* What is the difference between WebSocket and server-sent events?
WebSocket is an open line in both directions. SSE goes only from server to client, over normal HTTP, and connects again by itself. For scores or progress SSE is enough and simpler.

?* When do you choose asynchronous communication?
When the user needn't wait, when the receiver may be slow or down, or when several receivers want the same news. The price is that the result comes later and errors are harder to see.

? What is a webhook?
A call from another server to an address of mine when something happens. I check the signature, answer quickly, put the work into a queue, and make sure that the same event twice does no harm.

? What is long polling?
The client asks, and the server keeps the request open until there is news or a time limit is reached. Then the client asks again. It gives nearly live updates without a special protocol.

? Why is a long chain of calls dangerous?
The times add up, and so do the chances of a failure. One slow service at the end keeps all those before it waiting. I ask in parallel, use time limits, or turn steps into messages.

?+ How do you scale WebSockets over many servers?
Each server holds some of the lines. When a message has to reach a user on another server, a shared channel such as Redis Pub/Sub or Kafka carries it there, or a small table says which user is connected where.

?+ Why is gRPC faster than REST with JSON?
It sends compact binary data (Protocol Buffers) instead of text, and uses HTTP/2, so many calls share one connection. But often the network and the database take most of the time, so the gain can be small.

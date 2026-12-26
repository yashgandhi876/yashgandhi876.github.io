= Your tea stall is full. You can hire one very strong cook (scale **up**), or five normal ones (scale **out**). With five you need somebody at the door who sends the guests to a free cook. And the cooks must not keep a guest's order in their head, because next time somebody else may serve that guest.

## Up or out

| | Scale up (vertical) | Scale out (horizontal) |
|---|---|---|
| How | A bigger machine | More machines |
| Change in the program | None | It must keep no state |
| Limit | The biggest machine you can buy | Very far away |
| If one breaks | All is down | The others go on |
| Good for | Databases, the first months | App servers, workers |

Begin with up: it is only a click, and there is nothing to rebuild. Go out when you need to survive a broken machine, or when the bigger one gets too expensive.

## Stateless: the condition for scaling out

A server is **stateless** if it remembers nothing between two requests. Any server can then answer any request.

```sys The servers keep nothing. Sessions and uploaded files live in shared places. | A load balancer sends to three equal app servers. All use the same session store and the same file storage.
lb 0,1 edge Load balancer
a 1,0 app Server A
b 1,1 app Server B
c 1,2 app Server C
s 2,0 store Session store / who is logged in
f 2,2 store File storage / uploads
lb > a
lb > b
lb > c
a > s
b > s
b > f
c > f
```

Look for these four hidden memories before you add a second server:

- **Logins** in the memory of the server. Put them in a shared store, or in a signed token (see the [JWT guide](../jwt-field-guide/)).
- **Uploads** on the local disk. Put them in object storage.
- **Timers**: “every night at 2” now runs on every server. Let only one do it.
- **A cache in the program**: each server has its own, and they may disagree for a while. Decide if that is fine.

**Sticky sessions** are the quick way around: the balancer always sends a user to the same server. It works, but if this server dies, its users are logged out, and the load is no longer even.

## Who gets the next request?

@demo balance

| Way | How | Good when |
|---|---|---|
| Round robin | One after the other | All servers and requests are about the same |
| Weighted | Big ones get more | Machines of different size |
| Least connections | Whoever has least open work | Some requests take much longer |
| Two random, take the better | Ask only two, choose the less busy | Very many servers |
| Hash of user or key | The same user always gets to the same server | A cache in the server should be useful |

```problem lb | A load balancer | medium
Write `Balancer`. `next()` returns the server with the **fewest open requests**. If several have the same number, take the one that comes first in the list. `done(server)` says that one request of this server has finished. `down(server)` takes it out for good. If no server is left, `next()` returns `none`.
cls: Balancer
op: Balancer(List<String> servers)
op: String next()
op: void done(String server)
op: void down(String server)
test: Balancer(["a", "b"]); next(); next(); next() => ["a", "b", "a"]
test: Balancer(["a", "b"]); next(); next(); done("b"); next() => ["a", "b", "b"]
test: Balancer(["a", "b", "c"]); down("a"); next(); next(); next() => ["b", "c", "b"]
test: Balancer(["a"]); down("a"); next() => ["none"]
hint: A LinkedHashMap from the name to the number of open requests keeps the order.
hint: Go over all entries and remember the best. Use < and not <=, so that the first one wins.
after: This is “least connections”. A real balancer finds out by itself who is down, by asking for a health page.
java:
class Balancer {
  private final Map<String, Integer> open = new LinkedHashMap<>();
  Balancer(List<String> servers) { for (String s : servers) open.put(s, 0); }
  String next() {
    String best = null;
    for (String s : open.keySet()) if (best == null || open.get(s) < open.get(best)) best = s;
    if (best == null) return "none";
    open.put(best, open.get(best) + 1);
    return best;
  }
  void done(String server) { if (open.containsKey(server)) open.put(server, open.get(server) - 1); }
  void down(String server) { open.remove(server); }
}
```

## Are you well?

The balancer asks each server every few seconds: `GET /health`. After, say, three bad answers it sends nothing there any more. When the answers are good again, the server comes back.

! Don't let `/health` check the database. If the database has a hiccup, **all** servers report “ill” at the same moment, the balancer takes them all out, and a small problem becomes a total failure.

## More servers by themselves

**Autoscaling** watches a number, such as processor load or the length of the queue, and adds or removes servers. It needs a few minutes, so keep some room for the first wave. For a sale at 8 o'clock, start the servers at half past seven. How Kubernetes does it is in the [Docker and Kubernetes guide](../docker-field-guide/resources.html).

## Play: hold the shop up

Here everything comes together. Turn up the visitors until something gets red. Then add **only** what helps.

@demo lab

```quiz Ten app servers, one database. The pages are slow, and the database is at 100%. You add ten more app servers. What happens?
- Twice as fast | Only if the app servers were the slow part.
* It gets worse | Now twice as many servers ask the same tired database. Always look for the part that is full, the bottleneck.
- Nothing | More servers open more connections and send more work.
```

?* What is the difference between vertical and horizontal scaling?
Vertical: a bigger machine. Simple, but it has a limit and is a single point of failure. Horizontal: more machines. It goes further and survives failures, but the servers must be stateless and the data has to be shared.

?* What does stateless mean, and why does it matter?
The server keeps nothing between two requests that it can't lose. Sessions and files are in shared stores. So any server can answer, and I can add, remove and replace servers at any time.

?* Which load balancing algorithms do you know?
Round robin, weighted round robin, least connections, and hashing by user or IP. I take round robin for equal, short requests, and least connections if some take much longer.

? What are sticky sessions, and what is the problem?
The balancer sends a user always to the same server, because the session is in its memory. If the server dies, the session is gone, and load gets uneven. Better to store sessions outside.

? What does a health check do?
The balancer calls a small page on each server regularly. If it fails several times, the server gets no more requests. The page should check only the server itself, not its database.

? What is a bottleneck?
The part that is full first and slows down everything else. Making other parts bigger doesn't help. After you fix it, the next one shows up somewhere else.

?+ How do you take a server out without breaking running requests?
Tell the balancer to send nothing new, let the running requests finish, usually for up to 30 seconds, then stop it. This is called connection draining or graceful shutdown.

?+ How do users reach a second data centre?
DNS or a global balancer sends them to the nearest one that is healthy. The hard part is the data: either one place takes all writes, or you must solve conflicts between the two.

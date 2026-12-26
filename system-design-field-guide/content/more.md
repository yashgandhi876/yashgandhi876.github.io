= A chef doesn't learn a thousand recipes by heart. She knows what is special about each dish: with risotto it is stirring, with steak it is heat. Here you get eight designs with the **one thing** that is special about each. The rest is what you already know.

> How to practise: read only the title and the needs. Take 20 minutes and draw it yourself. Then compare. Reading alone feels good, but teaches little.

```card 1. Ride hailing (Uber, Ola)
Needs: See drivers nearby, ask for a ride, be assigned one driver, follow the car.
Special: Where is somebody **near me**, when a million cars move every few seconds?
Idea: Divide the map into small cells (geohash, S2 or H3). Each car is in one cell. “Near” means my cell and its neighbours. The positions are only in memory, because in five seconds they are old anyway.
Flow: The car sends its place every 4 seconds. A request looks for cars in the cells, sorts by driving time, and offers the ride to one driver after the other.
Trap: Two passengers get the same driver. Assigning must be one atomic step, as with the cinema seat.
Then: Price by demand per cell. The ride itself is a state machine: asked, assigned, arrived, driving, done.
```

```sys Ride hailing. Positions are quick and forgettable, rides are safe and permanent. | Driver phones send positions to a location service with an in-memory store by map cell. The rider asks the matching service, which looks up cars and writes the ride into a ride database.
d 0,0 client Driver
r 0,1 client Rider
l 1,0 app Location service
m 1,1 app Matching
g 2,0 store Cars by cell / in memory
t 2,1 store Rides / safe
d ~> l : place
l > g
r > m : ride, please
m > g : who is near?
m > t : assign
```

```card 2. Video (YouTube, Netflix)
Needs: Upload a video, watch it without stopping, on every device and every line.
Special: Huge files, and each viewer has a different connection.
Idea: Cut the video into pieces of some seconds, and make each piece in several qualities. The player chooses for each piece what the line can carry just now (adaptive streaming, HLS or DASH).
Flow: Upload in parts straight to object storage, then a queue, then many workers in parallel, then CDN.
Trap: The traffic is the most expensive part. Nearly everything has to come from the CDN.
Then: Popular films are put close to the viewers at night. Rare ones come from the middle. Count views through a queue.
```

```card 3. Search suggestions (typeahead)
Needs: While typing, show the ten best endings, in under 100 ms.
Special: A request for **each letter**.
Idea: Calculate the ten best for each beginning in advance (`te` → tea, tennis, …) and only look them up. A trie or a key-value table by beginning.
Flow: Searches are counted through a queue. A job builds new lists every hour. The service has them in memory.
Trap: Don't ask after each key press: the browser waits 100 ms for a pause and remembers answers.
Then: Filter bad words. Mix in what is popular right now, and what this user has searched for.
```

```card 4. Web crawler
Needs: Visit billions of pages, store them, come again.
Special: Never the same page twice, and don't knock over any website.
Idea: A queue of addresses per website, with a pause between two visits. A Bloom filter remembers which addresses are known.
Flow: Take an address, check robots.txt, load, store the content, find links, put the new ones into the queue.
Trap: Endless calendars (“next month”) and pages with a different address and the same content. Limit the depth, compare a hash of the content.
Then: Important pages more often. News every few minutes, an old blog once a month.
```

```card 5. Notifications
Needs: Email, SMS and push for all other services, millions at once.
Special: Foreign providers are slow and fail, and nobody wants the same SMS three times.
Idea: One queue per channel, so a slow SMS provider doesn't stop the emails. An id for each message against doubles.
Flow: A service says “tell Rhea that …”. Look at her settings, fill in the template, put it into the queue, a worker sends it and repeats with growing pauses.
Trap: Advertising must not push aside the login code. Separate queues by importance.
Then: Night rest by time zone, several messages in one, a second provider as a spare.
```

```card 6. File sharing (Dropbox, Google Drive)
Needs: A folder that is the same on all devices.
Special: Only one word changes in a file of 1 GB.
Idea: Cut files into blocks of about 4 MB and name each by its hash. Only new blocks are uploaded. Equal blocks are stored once.
Flow: Blocks go to object storage. The database only knows: file, version, list of blocks. Other devices are told that something has changed, and fetch the missing blocks.
Trap: Two people change the same file offline. Keep both: “report (Amit's copy)”.
Then: Older versions are free of charge: an old list of blocks. Clean up blocks that no list needs any more.
```

```card 7. Payments
Needs: Take money from a card, give it to the shop, never twice, never lose track.
Special: The bank doesn't answer. Was the money taken or not?
Idea: An idempotency key per payment, a state machine, and a **ledger** in which each movement is written twice (from, to) and nothing is ever changed.
Flow: Store “started”, ask the bank, store the result. If the answer is missing: don't try again blindly, but ask for the state with the same key.
Trap: “Time-out” isn't “failed”. It is “unknown”.
Then: Every night compare your own list with that of the bank (reconciliation). Card data belongs to a specialised provider and not into your database.
```

```card 8. Leaderboard and live scores
Needs: Points of millions of players, the top 100, and “I am number 48,213”.
Special: The rank changes for many with each point.
Idea: A sorted set in memory. The [Redis guide](../redis-field-guide/sets.html) shows how it works.
Flow: The game reports the result, the server checks it, changes the points, and tells viewers through server-sent events.
Trap: Never believe points that the phone has calculated. The server must check.
Then: One board per week. For the far ranks “about the top 12%” is enough.
```

## Recognise the heart

```sort heart | Which idea solves the special problem?
Find restaurants within two kilometres => Map cells | Look only into my cell and its neighbours.
A film must run on a poor mobile line => Pieces in several qualities | The player changes the quality from piece to piece.
Find out if a page was visited before, among ten billion => Bloom filter | Little memory. “Surely not” is always right.
A change in a large file should be on the other laptop in seconds => Blocks named by their hash | Only the changed block travels.
The bank didn't answer => Idempotency key and asking for the state | The same key means: the same payment.
```

```problem cell | Who is near? | medium
The map is divided into squares with the side `side`. Cars are given as `name:x,y` with whole numbers from 0 on. Return the names of all cars in the square of the rider **or in one of the eight around it**, sorted by their distance to the rider (as the crow flies), and by name if it is equal.
fn: List<String> near(List<String> cars, int x, int y, int side)
test: ["a:5,5", "b:15,5", "c:95,95"], 6, 6, 10 => ["a", "b"]
test: ["a:29,0", "b:30,0"], 15, 0, 10 => ["a"]
test: ["b:0,3", "a:3,0"], 0, 0, 10 => ["a", "b"]
test: [], 1, 1, 10 => []
hint: The square of a point: x / side and y / side.
hint: Two squares are neighbours if both numbers differ by at most 1.
hint: Compare dx*dx + dy*dy. You don't need the root.
after: Here you still go over all cars. In the real system a map from square to cars gives you the nine squares directly.
java:
List<String> near(List<String> cars, int x, int y, int side) {
  record Car(String name, int far) {}
  List<Car> found = new ArrayList<>();
  for (String c : cars) {
    String[] p = c.split(":"), at = p[1].split(",");
    int cx = Integer.parseInt(at[0]), cy = Integer.parseInt(at[1]);
    if (Math.abs(cx / side - x / side) > 1 || Math.abs(cy / side - y / side) > 1) continue;
    found.add(new Car(p[0], (cx - x) * (cx - x) + (cy - y) * (cy - y)));
  }
  found.sort((a, b) -> a.far() != b.far() ? Integer.compare(a.far(), b.far()) : a.name().compareTo(b.name()));
  List<String> out = new ArrayList<>();
  for (Car c : found) out.add(c.name());
  return out;
}
```

Designs that fit entirely into one tool are in its own guide: a [rate limiter](../redis-field-guide/problems.html) in Redis, [photos for a million users](../s3-field-guide/problems.html) in S3, [an order pipeline](../kafka-field-guide/problems.html) in Kafka. Designing a chatbot with a language model is in the [AI guide](../ai-field-guide/problems.html).

?* How do you design Uber?
Cars send their place every few seconds into a store in memory, sorted by map cells. A request looks at its own cell and the neighbours, sorts by driving time and offers the ride to a driver. The assignment is atomic. The ride is a state machine in a safe database.

?* How do you design YouTube?
Upload in parts to object storage, a queue, workers cut the video into pieces and make several qualities, a CDN delivers. The player chooses the quality for each piece. The database only holds details such as title and state.

?* How do you design a notification system?
Services send wishes to one interface. After checking the user's settings, messages go into queues per channel and importance. Workers send them through providers, repeat with pauses, and recognise doubles by an id.

? How do you design search suggestions?
For each beginning, the ten best endings are calculated in advance and kept in memory. Counting runs through a queue, and new lists come every hour. The browser waits for a short pause in typing and caches.

? How do you design a web crawler?
A queue per website with pauses, a Bloom filter for known addresses, workers that load and find links, hashes against equal content. It follows robots.txt and has a limit for depth.

? How do you design Google Drive?
Files as blocks named by their hash in object storage, and in the database the versions as lists of blocks. Only new blocks travel. Other devices get a message. With conflicts both versions are kept.

? A payment has timed out. What do you do?
I treat it as unknown, and not as failed. I ask the provider for the state with the same idempotency key, and only then decide. The nightly comparison finds what is still left.

?+ Why not simply calculate the distance to all cars?
With a million cars and thousands of requests per second that would be billions of calculations. The cells reduce it to a few dozen cars.

?+ What do all these designs have in common?
A quick path that the user waits for, and a slow path behind a queue. One place with the truth, and copies for reading. And an id that makes repeating harmless.

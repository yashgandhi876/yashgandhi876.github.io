= You ask a builder for “a nice house”. A good builder first asks: how many people, how many rooms, is there snow, what is the budget? A bad builder starts laying bricks. Every design starts with these questions.

## Two kinds of needs

**Functional**: what the system does. “A user can send a photo.”

**Non-functional**: how well it does it. “It arrives within two seconds, even on New Year's Eve.”

The first kind gives you the parts. The second kind decides how you build them. A diary for one person and a diary for fifty million people do the same thing, but they look completely different inside.

| Quality | The question behind it | Ask it like this |
|---|---|---|
| Scale | How much? | How many users a day, and how many in the busiest minute? |
| Speed (latency) | How fast? | How long may a user wait? |
| Availability | How often may it be down? | What happens if it is down for ten minutes? |
| Consistency | May two people see different things for a moment? | Is an old value annoying, or is it wrong? |
| Durability | May something get lost? | What if the last second of data is gone? |
| Security | Who may see what? | Is there money, or private data? |
| Cost | What may it cost? | How many people build it and look after it? |

! “Fast, safe, always there and cheap” is no answer. Every quality costs something, often another quality. Ask which **one** matters most.

```sort fn | Food delivery. Functional or non-functional?
A guest can order from a menu. => Functional | It says what the system does.
The menu opens in under one second. => Non-functional | How fast.
The rider sees the next address. => Functional | Something the rider can do.
No paid order is ever lost. => Non-functional | How safely the data is kept. This is durability.
At lunch ten times as many orders come in. => Non-functional | How much. This is scale.
A guest can cancel within one minute. => Functional | A rule for what a guest can do.
```

## The plan for any design question

You can use the same seven steps for every high-level design. All worked examples in this guide follow them.

```flow
Needs: what must it do, and what do we leave out?
Numbers: how much, how often, how big?
API: what can be asked from outside?
Data: what do we store, and how do we look for it?
Drawing: the simplest thing that works
Trouble spots: what gets slow or breaks first?
Wrap up: what did we give up, and what comes next?
```

**Why this order?** Each step uses the one before. The numbers tell you whether one database is enough. The questions that you ask your data decide which kind of store fits. If you begin with the drawing, you guess.

```order plan | Someone wants a “photo sharing app”. Put the steps in a good order.
Agree on the two or three things it must do | Otherwise you design the wrong app.
Ask how many people upload and look, and what must never go wrong | Now you know how hard it is.
Work out rough requests per second and storage | Numbers decide between simple and big.
Write down the API: upload a photo, get a photo, get a feed | It fixes what goes in and out.
Choose what is stored where, and by which key it is found | This follows from the questions in the API.
Draw the simplest design that does the job | Now every box has a reason.
Find the first thing that breaks, and repair it | This is where the interesting talk begins.
```

## Make it smaller

Nobody can design “Instagram” in 45 minutes. Say what you take and what you leave out:

~ “I will cover posting a photo and seeing the feed. I leave out stories, chat and ads. Is that the part you want to talk about?”

## Turn soft words into numbers

“It should be fast” can't be tested. This can: “99 of 100 searches answer in under 300 milliseconds.” Do this with every soft word.

| Soft | Sharp |
|---|---|
| Many users | 10 million a month, 1 million a day, 5,000 at the same time |
| Always available | 99.9% of requests succeed, measured each month |
| Nothing gets lost | A saved order survives the loss of one data centre |
| Up to date | A new price is visible everywhere within 10 seconds |

## Read more, or write more?

One question decides more than most others: is it read more often than written?

- A shop, a news site, a URL shortener: often 100 reads for one write or more. Copies and caches help a lot.
- Sensors, logs, clicks: nearly only writes. Copies help nothing. You need stores that write quickly, and you collect many small writes into one.

```quiz For which of these is a slightly old answer a real problem?
- The number of likes under a photo | Nobody notices 1,204 instead of 1,207.
- The list of popular films | It changes slowly, and nobody is harmed.
* The number of free seats at the moment you pay for one | Two people could buy the same seat. Here you must ask the source.
```

?* What are functional and non-functional requirements?
Functional: what the system does, for example “a user can book a seat”. Non-functional: how well, for example how fast, how often available, how safe. The second kind decides most of the architecture.

?* How do you begin a system design question?
I agree on the two or three main features and on what to leave out. Then I ask for the size and for what must never go wrong. I work out rough numbers, write the API and the data, and only then draw the simplest design that works.

?* What does scalability mean?
The system can handle more work by getting more resources, without being built again. In the best case, twice the servers handle about twice the work.

? What is the difference between latency and throughput?
Latency is how long one request takes. Throughput is how many are done per second. A bus has high throughput and poor latency. A motorbike is the other way round.

? Which non-functional need do people forget most?
How it is run every day: who gets told when it breaks, how a new version gets out, how a mistake is undone, and what it costs. Also deleting data when a user asks for it.

? The interviewer gives you no numbers. What do you do?
I assume some, say them out loud, and ask if they are fine: “I assume ten million users, one in ten active each day.” Then I use them.

?+ Two needs are against each other. How do you decide?
I ask what a mistake would cost. An old price for ten seconds costs little, a lost order costs money and trust. Then I say clearly which one wins, and for which part. Different parts of one system may decide differently.

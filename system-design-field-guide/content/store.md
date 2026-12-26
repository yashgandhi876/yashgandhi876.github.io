= In a kitchen you have a fridge, a shelf, a spice rack and a drawer for knives. You could put everything into the fridge. It would work, but not well. Data is like that: ask what you want to do with a thing, then choose the cupboard.

## The one question that decides

Don't ask “How does the data look?” Ask: **“Which questions will I ask it, and how often?”** Write down the three most frequent ones. They choose the store.

- “Give me the basket of user 7.” One key, one thing.
- “Which customers bought tea in May, but not in June?” Many things, combined freely.
- “Which products sound like ‘blutooth hedphones’?” Words with mistakes in them.

Three questions, three different cupboards.

## Eight kinds of cupboard

| Kind | Think of | Strong at | Not for | For example |
|---|---|---|---|---|
| **Relational** (SQL) | tables with strict columns | links between things, transactions, new questions | huge write loads on one machine | PostgreSQL, MySQL |
| **Document** | folders with forms | things that you read as a whole, changing shape | many links between them | MongoDB |
| **Key-value** | a cloakroom: number in, coat out | extreme speed by key | searching by content | Redis, DynamoDB |
| **Wide-column** | a diary per key, sorted by time | very many writes, read by key and range | questions you didn't plan | Cassandra |
| **Search engine** | the index at the back of a book | words, typing mistakes, ranking | being the only truth | Elasticsearch, OpenSearch |
| **Graph** | people with threads between them | “friends of friends of friends” | simple lists | Neo4j |
| **Time series** | a thermometer that writes every second | numbers over time, averages per hour | changing old values | Prometheus, TimescaleDB |
| **Object storage** | a warehouse for crates | large files, cheap, endless | changing small parts of a file | S3 |

Three of them have a guide of their own: [SQL](../sql-field-guide/), [MongoDB](../mongodb-field-guide/) and [S3](../s3-field-guide/).

> If you are not sure, take a relational database. It answers questions that you don't know yet, it keeps your money straight, and it carries most companies further than they think.

```sort cup | Which cupboard?
Orders, payments and the stock of a shop => Relational | They belong together, and money needs transactions.
Videos of 500 MB each => Object storage | Large files that never change in the middle.
The session of a logged-in user => Key-value | One key, very often, and it ends by itself.
“Find shoes”, also with typing mistakes => Search engine | It is made for words and ranking.
The temperature of 50,000 machines, every second => Time series | Numbers over time, and later averages of them.
“People you may know” over three corners => Graph | The links are the question.
```

## SQL or NoSQL?

The honest answer in one table:

| | Relational | Most NoSQL stores |
|---|---|---|
| Shape | fixed, checked by the database | free, checked by your program |
| Questions | nearly any, also later | those you planned for |
| Several things in one transaction | natural | limited, or it costs more |
| Spread over many machines | hard work, or a special product | built in |

The line is getting thinner. PostgreSQL stores JSON. MongoDB has transactions. Products such as CockroachDB or Spanner speak SQL and spread over many machines. So name the **need**, not the fashion: “I need transactions over orders and stock, and 50 writes per second. That is a relational database.”

## More than one cupboard

Large systems use several, each for its question. Then you need a clear rule: **one** of them has the truth. The others are copies that can be built again.

```sys One truth, two helpers. | The app writes products to the relational database. Changes flow through a queue to an indexer that fills the search engine. The app reads searches from the search engine and pictures from object storage.
app 0,1 app Shop app
db 1,1 store Products / the truth
s 1,0 store Search / a copy
f 1,2 store Pictures / files
q 2,1 queue Changes
i 2,0 app Indexer
app > db : write
app > s : search
app > f
db ~> q
q ~> i
i > s
```

! Don't let the app write to both, first to the database and then to the search. If it crashes in between, they are different for ever. Write to the truth, and let its changes flow to the copies. This is called **change data capture**, or the outbox pattern. The [Kafka guide](../kafka-field-guide/exactly.html) shows how it works.

## Transactions for today, a warehouse for questions

Reports read millions of rows. If they run on the shop's database, buying gets slow. So the data is copied, every night or all the time, into a **data warehouse** (BigQuery, Snowflake, Redshift). It stores column by column, which makes “sum of all sales per month” quick. A **data lake** is simpler still: all raw data as files in object storage.

```quiz A start-up builds a booking app. The founder wants Cassandra, “because Netflix uses it”. They expect 20 bookings a minute. Your answer?
* A relational database: bookings need transactions, and 20 a minute is tiny | The need decides. Netflix has another need.
- Cassandra, then we are ready for growth | You pay now, with missing transactions and questions you can't ask, for a problem that may never come.
- One of each kind, to be flexible | Every store has to be backed up, watched and understood.
```

?* SQL or NoSQL: how do you decide?
By the questions I ask the data. Links, transactions and unknown future questions: relational. Very many simple reads and writes by a known key, or a shape that changes a lot: NoSQL. Without a clear reason I take relational.

?* What kinds of NoSQL databases are there?
Key-value (Redis, DynamoDB), document (MongoDB), wide-column (Cassandra) and graph (Neo4j). Search engines and time series stores are often counted too.

?* Where do you store pictures and videos?
In object storage, with only the address and the details in the database. In front of it a CDN. It is cheap and endless, and the database stays small and quick.

? Why not use the search engine as the main database?
It shows changes a moment later, has no real transactions, and sometimes you must build the index again from the start. Then you need a source to build it from.

? What is a data warehouse?
A database for analysis. It holds copies of data from many systems and stores it by columns, so questions over millions of rows are quick. The daily work stays on the normal database.

? What is polyglot persistence?
Using several kinds of stores in one system, each for what it does best. The price: more to learn and to run, and copies that may differ for a moment.

?+ You have a relational database, and searching gets slow. What do you do first?
Look at the query and the indexes. Then try the text search inside the database. Only when that is not enough I add a search engine, fed from the changes of the database.

?+ How do you move from one database to another without a break?
Write to both, copy the old data over, compare them, switch the reads bit by bit, and at the end stop writing to the old one. At each step there must be a way back.

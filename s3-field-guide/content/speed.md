= A supermarket with many tills. One person with a hundred things at one till takes long. A hundred people at a hundred tills are quick. S3 is this supermarket: a single request isn't especially fast, but you may open as many tills as you like.
## Numbers to know
- A small object from S3 Standard needs roughly **100 to 200 milliseconds** until the first byte. Much slower than Redis, and slower than a disk.
- Per **prefix**: at least **3,500 writes** (PUT, COPY, POST, DELETE) and **5,500 reads** (GET, HEAD) per second.
- The number of prefixes has no limit. Ten prefixes: 55,000 reads per second.
A prefix here is any beginning of the key. S3 splits the names by itself when the load grows. It takes some minutes, and in the meantime you may get `503 Slow Down`. The right answer: wait a moment and try again, each time a little longer. The libraries do this.
@demo tills
! In old articles you read: “put random letters at the beginning of the key”. Since 2018 this is no longer necessary. Take names that fit your lists and rules, such as `logs/2026/12/01/`. Only if thousands of requests per second hit the **same new day**, spread them, for example `logs/a/…` to `logs/f/…`.
## Quicker with simple means
1. **Many at once.** Ten downloads in parallel instead of one after the other. This is the biggest lever.
2. **In pieces.** Big files: upload with multipart, download with byte ranges.
3. **Near.** The computer in the same region as the bucket.
4. **Fewer, bigger objects.** A million files of 1 KB are slow and expensive. Pack them together: 100 MB each is good for analysis.
5. **Caching.** CloudFront for people, a cache in memory for programs.
6. **A faster class.** Express One Zone, if you really need under 10 ms.
## Asking files with SQL
Data often lies as files in S3, and nobody wants to load it into a database first. This is a **data lake**. **Athena** asks the files with SQL, and you pay per amount of data it reads: about $5 per TB. So it is worth reading less:
@demo lake
| Trick | Effect |
|---|---|
| **Partitions**: `sales/year=2026/month=12/…` | only the folders that are needed |
| **Columns**: Parquet instead of CSV | only the columns that are needed, and packed small |
| **Bigger files** | fewer requests |
**S3 Tables** are special buckets for tables in the Apache Iceberg format. S3 cleans them up by itself and joins small files. **S3 Vectors** keep vectors for AI search. For interviews it is enough to know what they are for.
~ “S3 scales with parallelism: 3,500 writes and 5,500 reads per second and prefix, with any number of prefixes. I load in parallel, use multipart and byte ranges, avoid tiny files, and answer a 503 with waiting and repeating.”
```quiz An app gets many “503 Slow Down” after a sudden rush. What is the best first reaction?
* Wait longer with each try, and spread the load over more prefixes | S3 grows with the load, but needs some minutes for it.
- Open a second AWS account | The limit is per prefix, not per account.
- Take a more expensive storage class | Standard-IA has the same limits.
```
```quiz A query reads one month and two columns out of five years of CSV files. What helps most?
* Partitions by month, and Parquet | Then only the needed folders and columns are read. That saves time and money.
- Moving everything to Glacier | Then Athena can't even read most of it at once.
- Smaller files | Many tiny files make it slower.
```
?* How many requests can S3 handle?
At least 3,500 writes and 5,500 reads per second and prefix, and any number of prefixes.
?* How do you make S3 faster?
Work in parallel, multipart and byte ranges for big files, the same region, bigger files instead of many tiny ones, and CloudFront or a cache in front.
? Must keys begin with random letters?
No, not since 2018. S3 splits prefixes by itself. Only for extreme, sudden load on one prefix does spreading help.
? What does `503 Slow Down` mean?
Too many requests for this prefix right now. Repeat with growing pauses and a bit of chance.
? Why are many small files a problem?
Each one is a request with its own waiting time and price. Moves between classes also cost per object. Pack them together.
? What is a data lake?
Raw data of all kinds as files in S3, and several tools ask the same files: Athena, Spark, Redshift.
? How do you make Athena cheaper?
Partitions, Parquet and compression. You pay for the bytes that are read.
? What is Express One Zone for?
Very many small requests with an answer in under 10 ms, for example when training models. The data lies in one zone.
?+ What are S3 Tables?
Table buckets with Apache Iceberg built in: transactions, schema changes, older states of a table, and S3 looks after joining small files.

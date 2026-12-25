= Your clothes. What you wear every day hangs at the front of the wardrobe. The winter coat lies on top, a little further away. The wedding dress is in the cellar. The cellar is cheap, but you need time to get there.
## The classes
All of them keep your data equally safe: eleven nines. They differ in price, in speed, and in how many zones there are.
| Class | Storage per GB and month | Fetching 1 GB | Until the first byte | Smallest time |
|---|---|---|---|---|
| **Standard** | $0.023 | free | milliseconds | – |
| **Standard-IA** | $0.0125 | $0.01 | milliseconds | 30 days |
| **One Zone-IA** | $0.01 | $0.01 | milliseconds | 30 days |
| **Glacier Instant** | $0.004 | $0.03 | milliseconds | 90 days |
| **Glacier Flexible** | $0.0036 | $0.01, bulk free | minutes to 12 hours | 90 days |
| **Deep Archive** | $0.00099 | $0.02 | 12 to 48 hours | 180 days |
| **Intelligent-Tiering** | $0.023 and less | free | milliseconds | – |
| **Express One Zone** | $0.11 | extra per GB | under 10 ms | – |
Prices: N. Virginia, from the price list of AWS of December 2026, without tax and without discounts. Other regions cost more.
**IA** means “infrequent access”: seldom needed, but at once when you need it.
@demo price
Cheap storage has expensive fetching. So the question is not “how old is it?”, but “**how often do I read it?**”
## Three traps
1. **The smallest time.** Delete an object from Deep Archive after 10 days, and you still pay for 180.
2. **The smallest size.** In the IA classes and Glacier Instant, each object costs at least as much as 128 KB. A million small icons there are more expensive than in Standard.
3. **The move itself costs.** Each move is a request, up to $0.05 per 1,000 for Deep Archive. With millions of tiny files you pay more than you save.
! For the cellar, first pack small files together, for example as one zip or tar per day.
## Out of the cellar
Objects in Glacier Flexible and Deep Archive can't be read directly. First you **restore** them: S3 puts a copy beside it for some days.
```s3 Not at once
aws s3 mb s3://asha-old
echo "wedding 2015" > w.txt
aws s3 cp w.txt s3://asha-old/w.txt --storage-class DEEP_ARCHIVE
aws s3api get-object --bucket asha-old --key w.txt out.txt
aws s3api restore-object --bucket asha-old --key w.txt --restore-request 'Days=3,GlacierJobParameters={Tier=Standard}'
```
```page Wait, then read
aws s3 mb s3://asha-old
echo "wedding 2015" > w.txt
aws s3 cp w.txt s3://asha-old/w.txt --storage-class DEEP_ARCHIVE
aws s3api restore-object --bucket asha-old --key w.txt --restore-request 'Days=3,GlacierJobParameters={Tier=Standard}'
sleep 1h
aws s3api head-object --bucket asha-old --key w.txt --query Restore
sleep 12h
aws s3 cp s3://asha-old/w.txt -
sleep 4d
aws s3 cp s3://asha-old/w.txt -
```
| Fetching from | Expedited | Standard | Bulk |
|---|---|---|---|
| Glacier Flexible | 1 to 5 minutes | 3 to 5 hours | 5 to 12 hours |
| Deep Archive | – | within 12 hours | within 48 hours |
## “I don't know how often”
Then **Intelligent-Tiering** watches each object. 30 days unused: the price of IA. 90 days: the price of Glacier Instant. If somebody reads it, it comes back to the front. Fetching costs nothing. You pay a small fee for watching: $0.0025 per 1,000 objects and month. Objects under 128 KB are not watched.
## One zone
One Zone-IA keeps the data in a single zone. If that data centre is destroyed, the data is gone. Good for what you can make again: thumbnails, or a second copy. **Express One Zone** is also in one zone, but for the opposite reason: it lies right beside your servers and answers in under 10 ms. It is meant for machine learning and analysis, and needs a special kind of bucket, a **directory bucket**.
~ “I choose the class by how often it is read. Unknown pattern: Intelligent-Tiering. Seldom but at once: Standard-IA or Glacier Instant. Archive with hours of waiting: Glacier Flexible or Deep Archive. And I look at the smallest time and the 128 KB.”
```task k1 | Upload `scan.pdf` to `asha-docs` for a doctor's office. It is needed about once a quarter, but then at once. Choose the class with the cheapest storage that still answers in milliseconds.
hint: “Instant” is in the name. The value is GLACIER_IR.
given: aws s3 mb s3://asha-docs ;; echo scan > scan.pdf
sol:
aws s3 cp scan.pdf s3://asha-docs/scan.pdf --storage-class GLACIER_IR
```
```task k2 | `old.zip` in `asha-docs` lies in Glacier Flexible. Bring it back for 5 days, the cheapest way. It may take until tomorrow.
hint: restore-object with Days=5 and the tier Bulk.
given: aws s3 mb s3://asha-docs ;; echo zip > old.zip ;; aws s3 cp old.zip s3://asha-docs/old.zip --storage-class GLACIER
then: sleep 6h ;; aws s3 cp s3://asha-docs/old.zip - ;; sleep 7h ;; aws s3 cp s3://asha-docs/old.zip - ;; sleep 4d ;; aws s3 cp s3://asha-docs/old.zip - ;; sleep 1d ;; aws s3 cp s3://asha-docs/old.zip -
sol:
aws s3api restore-object --bucket asha-docs --key old.zip --restore-request 'Days=5,GlacierJobParameters={Tier=Bulk}'
```
```quiz Ten million icons of 2 KB each are seldom read. Someone wants to move them to Standard-IA. Good idea?
* No, it gets more expensive | Each one is charged as 128 KB, and ten million moves cost $100.
- Yes, IA is almost half the price | Only for objects from 128 KB on.
- Yes, but only after 30 days | The waiting time isn't the problem here, the size is.
```
?* Which storage classes are there?
Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant, Glacier Flexible, Deep Archive, and Express One Zone for very fast access.
?* When do you use Intelligent-Tiering?
When nobody knows how often the data is read, or when it changes. It moves each object by itself. Fetching costs nothing, watching a little.
?* What is the difference between the three Glacier classes?
Instant: milliseconds. Flexible: minutes to hours. Deep Archive: 12 to 48 hours, and the cheapest of all. The last two need a restore first.
? Is One Zone-IA less durable?
It is made for the same eleven nines, but inside one zone. If the zone is destroyed, the data is lost.
? Why can IA be more expensive than Standard?
Fetching costs extra, small objects count as 128 KB, and there is a minimum of 30 days.
? What does a restore do?
It makes a readable copy for some days. The original stays in its archive class.
? What is Express One Zone?
A class for speed, in one zone, in directory buckets: answers in under 10 ms and very many requests. More expensive to store, cheaper per request.
?+ How would you find out which class fits?
Storage Class Analysis watches the reads of a bucket for some weeks. Storage Lens shows the whole account. Then calculate storage plus fetching plus moves.

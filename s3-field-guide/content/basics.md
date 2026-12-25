= A cloakroom. You hand something in and get a number. With the number you get exactly that thing back. You can't change a button of the coat while it hangs there: you take it out, and hand in a new one. The room never gets full, and you pay per coat and day.
## Three words
**S3** means Simple Storage Service. It keeps files for you, any number, and hands them out over HTTP.
| Word | Means | Example |
|---|---|---|
| **bucket** | the container, with a name and a region | `asha-photos` |
| **object** | one file, with everything known about it | the bytes, the type, the time |
| **key** | the full name of the object in the bucket | `2026/goa/beach.jpg` |
The `aws` command talks to S3. Here it runs inside this page, with files that only exist here.
```s3 Your first bucket
aws s3 mb s3://asha-photos
echo "hello from Pune" > note.txt
aws s3 cp note.txt s3://asha-photos/letters/note.txt
aws s3 ls s3://asha-photos
aws s3 ls s3://asha-photos --recursive
aws s3 cp s3://asha-photos/letters/note.txt -
```
`mb` means “make bucket”. The `-` at the end means: show it here instead of saving it.
## There are no folders
A key is one long name. The `/` in it is a letter like any other. The console and `aws s3 ls` only **draw** folders: they group the names at each `/`. `PRE` in the list above means “prefix”, a common beginning.
@demo folders
So you never make a folder first. And “renaming a folder” means: copy every object to a new key and delete the old one. With a million objects this is a big job.
## Object, file or block storage?
| | Object (S3) | File (EFS) | Block (EBS) |
|---|---|---|---|
| Works like | a cloakroom | a shared drive in the office | a disk in one computer |
| You get to it by | HTTP and a key | a path, from many servers | a disk of one server |
| Change one byte in the middle | no, write the whole object | yes | yes |
| Size | without a limit | grows by itself | you choose it before |
| Good for | photos, videos, backups, logs, data for analysis | shared files of programs | databases, the system disk |
! S3 is not a database and not a hard disk. If something changes many times per second, or you must search inside it, it belongs somewhere else.
Since April 2026 there is also **S3 Files**: a bucket can be mounted like a shared drive. A fast file layer lies in front, and writes it back to the bucket in bundles. The bucket itself is still object storage.
## Durable is not the same as available
- **Durability**: is my file still there in ten years? S3 is made for 99.999999999% per year, “eleven nines”. With ten million objects you would lose one every ten thousand years, on average.
- **Availability**: does S3 answer right now? S3 Standard is made for 99.99% per year. That leaves about 53 minutes.
It gets there by keeping each object on many devices in at least three **Availability Zones**, which are separate data centres of one region.
> Eleven nines protect you from broken disks. They don't protect you from your own `delete`. For that you need versioning, chapter 5.
## A bucket lives in a region
You choose the region when you create it: near your users, or where the law wants the data. S3 never moves it out on its own. Moving means copying to a new bucket.
The name must normally be **unique in the whole world**, because it becomes part of a web address. 3 to 63 characters, small letters, digits and hyphens.
```page Names that don’t work
aws s3 mb s3://test
aws s3 mb s3://Asha_Photos
aws s3 mb s3://asha-photos
aws s3 mb s3://asha-photos
```
Since March 2026 you can also create buckets in a namespace that belongs to your account and region. Nobody else can take such a name.
~ “S3 is object storage over HTTP: buckets, keys, whole objects. It has no folders and no partial updates. It is made for eleven nines of durability across at least three zones, and I pay for what I store, for requests, and for traffic going out.”
```task b1 | Make a bucket called `asha-notes` and put the file `todo.txt` into it, under the key `2026/todo.txt`.
hint: mb, then cp. The key stands after the name of the bucket.
given: echo "buy tea" > todo.txt
sol:
aws s3 mb s3://asha-notes
aws s3 cp todo.txt s3://asha-notes/2026/todo.txt
```
```task b2 | “Rename” the object `old.txt` in the bucket `asha-notes` to `archive/old.txt`.
hint: cp and rm, or one command that does both, like in a shell.
given: aws s3 mb s3://asha-notes ;; echo hi | aws s3 cp - s3://asha-notes/old.txt
sol:
aws s3 mv s3://asha-notes/old.txt s3://asha-notes/archive/old.txt
```
```quiz You want to change one word in a 2 GB text file in S3. What happens?
* You upload the whole object again | S3 can't write into the middle of an object. For such cases many small objects are better.
- S3 changes only that word | There is no request for this.
- Only the changed block is sent | Block storage works like this, S3 doesn't.
```
?* What is S3, and how is it different from EBS and EFS?
Object storage over HTTP. EBS is a disk for one server, EFS a shared drive for many. S3 has no limit in size, is reached from anywhere, but only knows whole objects.
?* What are bucket, object and key?
The container, the file with its metadata, and its full name in the bucket.
?* What do “eleven nines” mean?
The durability: 99.999999999% per year that an object isn't lost. It is reached by copies in at least three zones. Availability is something else: 99.99% for Standard.
?* Are there folders in S3?
No. Keys are flat names. Tools use the prefix and `/` to draw folders.
? Why must the name of a bucket be unique in the world?
Because it is part of the address, `name.s3.region.amazonaws.com`. Since 2026 there are also names inside your own account and region.
? Is S3 global or regional?
The bucket and its data are in one region. The names and the list in the console look global.
? When would you not take S3?
For data that changes all the time in small places, for searching and joining, or if you need an answer in under a millisecond.
?+ What is S3 Files?
A shared file system in front of a bucket, since April 2026. Programs that only know files can use it. Changes reach the bucket with a small delay.

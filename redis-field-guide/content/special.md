= Sometimes “about right” is good enough, and saves an enormous amount of space. How many people were at the festival? Nobody needs the exact number, and nobody wants to keep a list with every name.
## HyperLogLog: count without a list
How many **different** visitors came today? A set knows exactly, but keeps every visitor: 10 million names need several hundred MB. A **HyperLogLog** needs at most **12 KB**, whatever the number, and is wrong by about 0.8%.
```redis Different visitors
PFADD day:mon asha ben asha chitra
PFADD day:tue ben dev
PFCOUNT day:mon
PFCOUNT day:mon day:tue
PFMERGE week day:mon day:tue
PFCOUNT week
```
How can this work? Think of throwing coins. If somebody tells you “my longest row of heads was ten”, they probably threw many times. HyperLogLog makes a random-looking number from each name, looks at its longest row of zeros, and guesses from this how many different names there were. To be more exact it does this in 16,384 groups.
@demo hll
It can't tell **who** was there. It only counts.
## Bloom filter: surely not, or maybe
“Is this name already taken?” A **Bloom filter** answers “surely not” or “probably yes”, and needs about 10 bits per name. In Redis 8 it is built in (`BF.ADD`, `BF.EXISTS`).
@demo bloom
It never overlooks somebody who is in it. But now and then it says “probably yes” for somebody who isn't. So it is a good doorkeeper: for “surely not” you save the trip to the database.
## Geo: what is near?
```redis Shops around Pune
GEOADD shops 73.8567 18.5204 Pune 72.8777 19.0760 Mumbai 77.2090 28.6139 Delhi
GEODIST shops Pune Mumbai km
GEOSEARCH shops FROMLONLAT 73.5 18.7 BYRADIUS 150 km ASC WITHDIST
TYPE shops
```
First comes the longitude, then the latitude. `TYPE` gives the trick away: it's a **sorted set**. Redis turns the place into one number (a **geohash**), so that places near each other mostly have numbers near each other.
## Vectors: what is similar?
Redis 8 has **vector sets**: each member is a point with hundreds of numbers, made by an AI model. `VSIM` finds the most similar ones. This is the base for “find texts with a similar meaning”. More on this in the [AI guide](/ai-field-guide/).
## Which structure?
| Question | Take |
|---|---|
| How many different, about? | HyperLogLog |
| How many different, exactly? | Set |
| Was this one there? Small number range | Bitmap |
| Was this one there? “Maybe” is enough | Bloom filter |
| What is near this place? | Geo |
| What is similar? | Vector set |
```task g1 | Count the different visitors of `v:jan` and `v:feb` together, without a new key.
hint: PFCOUNT takes several keys.
given: PFADD v:jan a b c ; PFADD v:feb c d
other: PFADD v:jan x
sol:
PFCOUNT v:jan v:feb
```
```task g2 | Which drivers in `drivers` are at most 5 km from `Station`, which is in the same key? Nearest first. `Station` itself may be in the answer.
hint: GEOSEARCH … FROMMEMBER … BYRADIUS … ASC
given: GEOADD drivers 73.874 18.529 Station 73.880 18.530 asha 73.850 18.520 ben 73.700 18.400 chitra
other: GEOADD drivers 73.874 18.529 Station 73.875 18.529 dev
sol:
GEOSEARCH drivers FROMMEMBER Station BYRADIUS 5 km ASC
```
```quiz A Bloom filter says “probably yes” for the user name asha. What do you know?
* Nothing for sure. You have to look in the database | “Yes” can be wrong. Only “no” is certain.
- The name is taken | It is likely, but not certain.
- The name is free | Then the answer would be “surely not”.
```
?* What is a HyperLogLog?
A structure that estimates the number of different elements with at most 12 KB and an error of about 0.81%. It can't list the elements.
?* What is a Bloom filter?
A row of bits and some hash functions. It says “surely not” or “probably yes”. Used against useless trips to the database.
?* How do you find drivers near a customer?
`GEOADD` with each new position, `GEOSEARCH` with a radius. One key per city keeps it small. Drivers that send nothing any more must be removed, for example with a second sorted set by time.
? How does Redis store places?
As a sorted set. Longitude and latitude are woven into one 52-bit number, so neighbours are mostly close together.
? Can you delete from a Bloom filter?
Not from a normal one, because the bits are shared. A **Cuckoo filter** can (`CF.DEL`).
? Set or HyperLogLog for unique visitors?
Set if you need the names or an exact number. HyperLogLog if there are millions and 1% doesn't matter.
?+ What is a Count-Min sketch?
It estimates how **often** something appeared, with fixed memory. It may guess too high, never too low. “Top-K” uses the same idea to find the most common ones.

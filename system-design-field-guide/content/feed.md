= A newspaper can be delivered in two ways. The paper boy puts one into each letter box in the morning: much work for him, no wait for you. Or you go to the kiosk and collect what interests you: no work for him, but you wait. A news feed has exactly this choice.

## Needs and numbers

- A user posts something (text, photo).
- The start page shows the newest posts of all the people one follows.
- We leave out: comments, stories, ads.

What matters: the feed opens in under half a second. A post may reach others some seconds late.

Take 300 million users a day. Each one looks at the feed 10 times and posts once every second day.

```guess reads | 300 million users open their feed 10 times a day. How many feeds per second is that on average?
answer: 34700
unit: feeds per second
within: 1.4
hint: 3 billion a day. 1 million a day is about 12 per second.
after: About 35,000 per second, at busy times over 100,000. New posts: 150 million a day, about 1,700 per second. So reading is 20 times as frequent, and each reading needs the posts of hundreds of people.
```

## The heart: when do you do the work?

@demo fanout

| | Fan-out on write (push) | Fan-out on read (pull) |
|---|---|---|
| When somebody posts | put the post's id into the feed of **each** follower | only store the post |
| When somebody looks | read one finished list | ask all the people one follows, then merge |
| Quick for | the reader | the writer |
| Bad for | stars with 50 million followers | people who follow 2,000 others |
| Wasted work | for users who never come back | the same merging again and again |

**The solution of the big networks: both.** Normal people: push. Stars: pull. When you open your feed, you get your finished list, and the newest posts of the five stars you follow are mixed in. And for users who haven't been there for weeks, the list isn't kept at all. It is built when they come back.

```sys Post on the left, read on the right. In the middle lie finished lists of ids. | A post is stored and goes into a queue. Fan-out workers ask for the followers and write the post id into feed lists. The feed service reads the list, mixes in stars, and loads the posts.
w 0,0 client Author
p 1,0 app Post service
ps 2,0 store Posts
q 1,1 queue New post
f 2,1 app Fan-out / to followers
l 3,1 store Feed lists / only ids
r 4,2 client Reader
fs 4,1 app Feed service / mixes in stars
w > p
p > ps
p ~> q
q ~> f
f > l : add id
fs > l : read list
r > fs
```

The lists hold only **ids**, not whole posts. If somebody corrects a typing mistake, there is one place to change. And keep only the newest 500 or so: hardly anybody scrolls further. For older ones you ask in the slow way.

```problem merge | Mix in the stars | medium
You get several lists of posts, each as `time:id`, newest first. Merge them into one feed, newest first, with at most `limit` ids. If two have the same time, the smaller id comes first (compared as text). A post that occurs twice appears only once.
fn: List<String> feed(List<List<String>> lists, int limit)
test: [["9:a", "4:b"], ["7:s"]], 10 => ["a", "s", "b"]
test: [["9:a", "4:b"], ["7:s", "6:t"]], 2 => ["a", "s"]
test: [["5:b"], ["5:a"]], 5 => ["a", "b"]
test: [["5:x", "1:y"], ["5:x"], []], 5 => ["x", "y"]
hint: Simple way: put all into one list, sort it, then go through it with a set.
hint: Quicker for large lists: a PriorityQueue holds only the head of each list.
after: With a heap you only touch as many posts as you show, not all of them.
java:
List<String> feed(List<List<String>> lists, int limit) {
  List<String[]> all = new ArrayList<>();
  for (List<String> one : lists) for (String p : one) all.add(p.split(":"));
  all.sort((a, b) -> {
    int byTime = Integer.compare(Integer.parseInt(b[0]), Integer.parseInt(a[0]));
    return byTime != 0 ? byTime : a[1].compareTo(b[1]);
  });
  Set<String> out = new LinkedHashSet<>();
  for (String[] p : all) if (out.size() < limit) out.add(p[1]);
  return new ArrayList<>(out);
}
```

## API and data

```show The feed comes in pages, with a pointer and not with a page number
POST /posts            { "text": "…", "photo": "…" }
GET  /feed?limit=20
  200  { "posts": [ … ], "next": "2026-03-01T10:15:00Z_8812" }
GET  /feed?limit=20&after=2026-03-01T10:15:00Z_8812
```

| What | Asked by | Where |
|---|---|---|
| Posts | id | sharded by post id |
| Who follows whom | “who follows me?” and “whom do I follow?” | two tables, one for each direction |
| Feed lists | user | in memory, can be built again |
| Photos | address | object storage and CDN |

## By time or by interest?

By time is simple and honest. By interest means: collect some hundred candidates, calculate for each how much it probably interests you (who wrote it, how new is it, what have you liked before), sort, and mix, so that not ten posts by the same person stand in a row. The way to the candidates stays the same as above. This splits the problem well: first **collect**, then **rank**.

## Trouble spots

- **A star posts.** Pull, and their newest posts in the cache of each server.
- **Somebody deletes a post.** The id is still in millions of lists. Leave it there. When loading the posts, it is missing and is left out.
- **Somebody unfollows or blocks.** Filter when reading. For blocks this is a must, at once.
- **The feed lists are lost.** They are copies. Build them from posts and follows, first for the people who are online.
- **My own post is missing.** Put it into my own feed directly, before the queue.

```quiz A user has 80 million followers and posts five times a day. What do you do?
- Write into all 80 million lists, but more slowly | Then some followers see the post hours later, and all other posts wait in the same queue.
* Don't write into the followers' lists. Mix the posts in when reading | 400 million writes a day for one single person, and most followers don't look today.
- Forbid so many followers | They are the reason why people come.
```

?* How do you design a news feed?
Store the post, then a queue, then workers write its id into the finished feed lists of the followers. For stars this is left out, and their posts are mixed in when reading. The feed service reads the list, loads the posts from a cache, and filters blocked and deleted ones.

?* What is fan-out on write and fan-out on read?
On write: when posting, the post is put into each follower's list, so reading is quick. On read: the feed is put together only when somebody looks, so posting is quick. Most take a mix, depending on the number of followers.

?* What is the celebrity problem?
Someone with millions of followers causes millions of writes with a single post. That blocks the queue for all others. So for such accounts the posts are fetched when reading, and cached well.

? Why only ids in the feed lists?
Small, and a change to a post happens in one place. The posts themselves come from a cache by id, many at once in one call.

? How do you scroll on without seeing things twice?
With a pointer to the last post seen (time and id), and not with page numbers. New posts at the top then don't move anything.

? How do you store who follows whom?
Two tables, or the same one sorted in two ways: by follower and by followed. Both questions are asked all the time, and with sharding each needs its own key.

?+ How do likes work for a post with a million likes?
One row per like, so that nobody likes twice, and the number separately. It is collected in memory and written now and then. The number shown may be a few seconds old.

?+ How do you know that your ranking is good?
With an experiment: a small group gets the new ranking, and I compare for some weeks if they come back and what they hide, and not only how much they click.

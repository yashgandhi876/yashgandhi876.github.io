= You send a parcel. It goes to the post office, to a sorting hall, to a van and to a door. You never see these stations, but if you know them, you know where a parcel can get stuck. A click has stations too.

## All stations at once

```sys The usual path. Most systems use only some of these boxes. | The browser first asks DNS for the address, then the CDN. The CDN passes on to the load balancer, which sends to app servers. They use a cache and a database, and put slow work into a queue for workers.
user 0,1 client Browser or app
dns 0,0 edge DNS / name to address
cdn 1,1 edge CDN / files close to you
lb 2,1 edge Load balancer / picks a server
app 3,1 app App servers / the rules
cache 3,0 store Cache / quick copies
db 4,1 store Database / the truth
q 3,2 queue Queue / work for later
work 4,2 app Workers / slow jobs
user > dns
user > cdn : HTTPS
cdn > lb
lb > app
app > cache
app > db
app ~> q
q ~> work
```

@demo trip

## The stations, one by one

**DNS** is the phone book of the internet. It turns `shop.example` into an address such as `203.0.113.7`. The answer is remembered for a while (the time is called **TTL**). DNS can also send people to the nearest data centre. It is slow to change: old answers live on until their TTL is over.

**CDN** (content delivery network): many shelves all over the world. Pictures, scripts and videos lie close to the reader. A user in Mumbai doesn't have to wait for a server in Ireland.

**Load balancer**: stands in front of your servers and shares out the requests. It also notices when a server doesn't answer any more. More in the [next chapter](scale.html).

**API gateway**: a doorkeeper with more knowledge. It checks who you are, limits how often you may ask, and knows which service is behind which address. In small systems the load balancer does some of this, and there is no extra box.

**App server**: here are your rules. It should keep nothing in its own memory that it can't afford to lose.

**Cache**: a small, quick shelf for things that are asked for all the time.

**Database**: here is the truth. Everything else can be built again from it.

**Queue and workers**: for things that the user doesn't have to wait for, such as emails, invoices and small versions of photos.

```sort station | Which station is right for the job?
Turn a name into an IP address => DNS | The phone book.
Show the same logo to people on five continents => CDN | Same for everybody, and rarely changes.
Notice that one of ten app servers is dead => Load balancer | It asks each one regularly: “Are you well?”
Refuse a client that asks 1,000 times per second => API gateway | A rule for all services, kept in one place.
Make five sizes of an uploaded photo => Queue and workers | It takes seconds, and the user needn't wait.
Remember the order for good => Database | The truth has to survive a restart.
```

## Forward or reverse?

A **proxy** stands between two sides and speaks for one of them.

- A **forward proxy** stands in front of the **users**. The office network goes through it to reach the internet. The website sees only the proxy.
- A **reverse proxy** stands in front of the **servers**. The user sees only the proxy, and not what is behind it. Load balancers, CDNs and gateways are reverse proxies.

## Do it now, or do it later?

The most important question at each arrow: does the user have to wait for this?

```seq A photo is uploaded. The answer comes before the slow work is done. | The user sends a photo to the app. The app stores it, puts a job into the queue and says 202 accepted. Later a worker takes the job and makes the small pictures.
who: User | App | Queue | Worker
User > App : upload photo
App > App : save original
App ~> Queue : job: make small sizes
App ~> User : 202, thank you
note: The user is already happy. The rest takes 4 seconds.
Queue ~> Worker : job
Worker > Worker : 5 sizes
Worker ~> App : ready
```

The status 202 says: “I have taken it, and I will do it.” How a queue makes sure that no job gets lost is a topic of its own: see the [Kafka guide](../kafka-field-guide/).

! Each box you add can break, costs money and has to be looked after. Start with app and database. Add a box when you can say which problem it solves.

```quiz A shop has 200 visitors a day. A colleague wants CDN, gateway, cache, queue and three services. What do you say?
- Good, then we never have to change it | You will change it anyway, because you don't know the future yet.
* Start with one app and one database, and add a box when a number asks for it | The visitors fit on the smallest server. Each box would only bring work.
- At least the queue and the cache | They solve problems that this shop doesn't have.
```

?* What happens when you type a URL and press Enter?
The browser asks DNS for the address, opens a TCP connection and agrees on encryption (TLS). It sends an HTTP request. That goes over a CDN or load balancer to an app server, which asks a cache or database and sends the answer. The browser reads the HTML, fetches styles, scripts and pictures, and draws the page.

?* What is the difference between a load balancer and an API gateway?
A load balancer shares requests between equal servers. A gateway knows the services behind it: it checks the login, limits requests, and routes by path. Often you have both, with the balancer in front.

?* What is a CDN, and when do you use it?
Servers in many places that keep copies of files close to the users. Use it for everything that is the same for many people: pictures, video, scripts. It makes pages quicker and takes traffic away from your own servers.

? What is the difference between a forward and a reverse proxy?
A forward proxy speaks for the clients, for example in a company network. A reverse proxy speaks for the servers and hides them, as a load balancer does.

? What is the difference between layer 4 and layer 7 balancing?
Layer 4 sees only addresses and ports, so it is quick and simple. Layer 7 reads the HTTP request, so it can route by path, header or cookie, and it can end the encryption.

? Why put work into a queue?
The user gets a quick answer, a wave of requests is smoothed out, and if a worker crashes the job is done by another one. The price: the result comes later, and a job may run twice, so doing it twice must be harmless.

?+ The load balancer is one box. What if it breaks?
Then all would be down: it is a single point of failure. So there are at least two, and the second takes over the address if the first is silent. Managed balancers of cloud providers do this for you, over several data centres.

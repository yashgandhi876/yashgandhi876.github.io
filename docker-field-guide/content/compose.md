= A band plays from one sheet of music. Nobody has to tell each musician separately when to begin. **Compose** is this sheet for containers: one file says which containers there are, how they are connected and what they need. One command starts all of it.
## One file, one command
```run A shop with a cache
=== compose.yaml
services:
  web:
    image: shop:1
    ports:
      - "8080:8080"
    environment:
      GREETING: Namaste
    depends_on:
      - cache
  cache:
    image: redis:8-alpine
    volumes:
      - cache-data:/data

volumes:
  cache-data:
=== run
docker compose up -d
sleep 1
docker compose ps --format '{{.Service}}: {{.Status}}'
curl -s localhost:8080 | head -c 20
docker compose exec cache redis-cli set tea 20
docker compose exec web wget -qO- http://web:8080/health
```
Without Compose you would have typed: create a network, create a volume, two long `docker run`. The file also lies in git, so everybody in the team starts the same thing.
- Compose creates **its own network**. The services find each other by their **service name**: `cache:6379`.
- Everything gets the name of the folder in front: `shop-web-1`, `shop_cache-data`.
- `docker compose up` again changes only what is different. It compares, and that is an idea which you will meet again in Kubernetes.
## Up, down, and the dangerous -v
```run What does down delete?
=== compose.yaml
services:
  cache:
    image: redis:8-alpine
    volumes: [data:/data]
volumes:
  data:
=== run
docker compose up -d
sleep 1
docker compose exec cache redis-cli set tea 20
docker compose down
docker compose up -d
sleep 1
docker compose exec cache redis-cli get tea
docker compose down -v
docker compose up -d
sleep 1
docker compose exec cache redis-cli get tea
```
| Command | Containers and network | Volumes |
|---|---|---|
| `docker compose stop` | stopped, still there | stay |
| `docker compose down` | removed | **stay** |
| `docker compose down -v` | removed | **removed, with all data** |
## “Started” doesn't mean “ready”
`depends_on` in its short form only waits until the other container has **started**. A database then still needs seconds until it answers. So your app starts too early and falls over. The cure is a **health check**:
```run Wait until it is really ready
=== compose.yaml
services:
  web:
    image: shop:1
    depends_on:
      db:
        condition: service_healthy
  db:
    image: shop:2
    environment:
      BOOT: "4"
    healthcheck:
      test: wget -qO- localhost:8080/ready
      interval: 1s
      retries: 20
=== run
docker compose up -d
docker compose ps --format '{{.Service}}: {{.Status}}'
```
Here `db` is only a stand-in that needs four seconds to start. `web` really waited for it.
@demo ready
> Even so, your app must be able to live with the database being gone for a moment. Health checks help only at the start. Later, only trying again helps.
## Settings
```run Values from outside
=== .env
GREETING=Vanakkam
=== compose.yaml
services:
  web:
    image: shop:${VERSION:-1}
    environment:
      GREETING: ${GREETING}
=== run
docker compose up -d
sleep 1
docker compose exec web wget -qO- localhost:8080 | head -c 22
```
Compose fills in `${…}` from the file `.env` beside it. `${VERSION:-1}` has a default. Don't put `.env` with real passwords into git.
For developing, there is `docker compose watch`: it copies changed files into the running container. And with a second file (`compose.override.yaml`) you change single things for your computer.
! Compose runs on **one** machine. If this machine fails, everything is gone. For many machines, updates without a break and self-healing you need more: Kubernetes, from the next chapter on.
~ “Compose describes several containers in one file, for developing, tests and small servers. Services find each other by name. For the order I use health checks with service_healthy. down keeps the volumes, down -v deletes them.”
```task c1 | Write a `compose.yaml` with two services: `web` from `shop:1`, reachable on port 8080, and `cache` from `redis:8-alpine` with the volume `cache-data` on `/data`. Start it.
hint: The volume has to be named twice: in the service, and at the bottom under volumes.
start:
=== compose.yaml
services:
  web:
    image: shop:1
=== run
docker compose up -d
sol:
=== compose.yaml
services:
  web:
    image: shop:1
    ports:
      - "8080:8080"
  cache:
    image: redis:8-alpine
    volumes:
      - cache-data:/data
volumes:
  cache-data:
=== run
docker compose up -d
```
```task c2 | `web` needs the setting `DB_URL` (value `redis://cache`), otherwise it ends at once. It should also start only when `cache` is healthy. Complete the file and start it.
hint: environment for web, healthcheck for cache with redis-cli ping, and depends_on with condition: service_healthy.
state: then
start:
=== compose.yaml
services:
  web:
    image: shop:1
    environment:
      NEED_DB: "yes"
  cache:
    image: redis:8-alpine
=== run
docker compose up -d
then: sleep 2 ;; docker compose ps --format '{{.Service}} {{.State}}' ;; docker compose exec web printenv DB_URL ;; docker inspect shop-cache-1 -f '{{.State.Health.Status}}' ;; docker compose config | grep -c service_healthy
sol:
=== compose.yaml
services:
  web:
    image: shop:1
    environment:
      NEED_DB: "yes"
      DB_URL: redis://cache
    depends_on:
      cache:
        condition: service_healthy
  cache:
    image: redis:8-alpine
    healthcheck:
      test: redis-cli ping
      interval: 1s
=== run
docker compose up -d
```
```quiz You run `docker compose down -v` in the evening. What is missing in the morning?
* The data of your database | -v also deletes the named volumes of this project.
- Only the containers | This is so without -v.
- The images | They stay. --rmi would delete them.
```
?* What is Docker Compose for?
For several containers that belong together, described in one file. Good for developing, tests and small servers with one machine.
?* What does `depends_on` do?
It sets the order. In the short form it only waits for the start. With `condition: service_healthy` it waits for the health check.
?* How do services find each other in Compose?
By the service name, in the network that Compose creates.
? What is the difference between `down` and `down -v`?
`down` removes containers and networks. `-v` also removes the named volumes, and with them the data.
? How do you start three copies of a service?
`docker compose up -d --scale web=3`. The port must then not be fixed, or a load balancer goes in front.
? How do you keep developing and production apart?
A shared base file and a second one per environment. Or profiles for services that aren't always needed.
? Compose or Kubernetes?
Compose for one machine. Kubernetes for many machines, self-healing, updates without a break and automatic scaling, but with much more effort.
?+ What does a health check in the Dockerfile do?
Docker regularly runs a command and shows `healthy` or `unhealthy`. Plain Docker doesn't restart because of it. Kubernetes ignores it and has its own probes.

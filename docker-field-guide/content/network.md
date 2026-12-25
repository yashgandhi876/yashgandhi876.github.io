= Every container is a small house with its own address. Inside, `localhost` means “in my own house”. If you want to visit the neighbours, you need their name. And if somebody comes from the street, there must be a door: `-p`.
## The door: published ports
```run Closed and open
docker run -d --name closed shop:1
docker run -d --name open -p 9000:8080 shop:1
sleep 1
curl -sS localhost:8080
curl -s localhost:9000/health
docker port open
```
`-p 9000:8080` reads: port **9000 of your computer** leads to port **8080 of the container**. Outside first, inside second. Two containers can both use 8080 inside, but outside every number exists only once:
```run The port is taken
docker run -d --name one -p 8080:8080 shop:1
docker run -d --name two -p 8080:8080 shop:1
docker ps --format '{{.Names}}'
```
! `-p 5432:5432` opens the port for the **whole network**, not only for you. For a database on your laptop write `-p 127.0.0.1:5432:5432`. On a server with a public address, leave it out completely.
## Names instead of addresses
Containers find each other by **name**, if they are in the same network that you created. Docker has a small phone book (DNS) for it.
```run Find each other
docker network create shop-net
docker run -d --name cache --network shop-net redis:8-alpine
docker run -d --name web --network shop-net shop:1
sleep 1
docker run --rm --network shop-net redis:8-alpine redis-cli -h cache ping
docker exec web wget -qO- http://web:8080/health
docker run --rm redis:8-alpine redis-cli -h cache ping
```
The last one fails. It is in the **default** network `bridge`, and there are no names there. So always create your own network. Compose does it by itself.
Notice: between the containers no `-p` was needed. It is only for the way from outside.
@demo houses
## The localhost trap
The most frequent question in forums: “My app can't reach the database on localhost.”
```run Two faces of localhost
docker network create n
docker run -d --name cache --network n redis:8-alpine
sleep 1
docker run --rm --network n redis:8-alpine redis-cli -h localhost ping
docker run --rm --network n redis:8-alpine redis-cli -h cache ping
```
In the container `localhost` is the container itself, and there no Redis is running. The right address is the **name** of the other container.
There is also a trap the other way round. An app that listens only on `127.0.0.1` hears only itself:
```run It listens, but nobody gets in
docker run -d --name shy -p 8080:8080 -e HOST=127.0.0.1 shop:1
sleep 1
docker logs shy
docker exec shy wget -qO- 127.0.0.1:8080/health
curl -sS localhost:8080
```
So a server in a container has to listen on `0.0.0.0`, which means on all addresses. Many development servers have a switch `--host` for this.
And how does a container reach a program on your laptop? With the name `host.docker.internal`. On Linux add `--add-host=host.docker.internal:host-gateway`.
## The kinds of networks
| Driver | What it is | For |
|---|---|---|
| `bridge` | a private network on this computer, with a way out | normal |
| `host` | no separation, the container uses the network of the host | very high speed, special tools. `-p` has no effect. |
| `none` | no network at all | calculations that mustn't talk to anybody |
| `overlay` | one network over several machines | Docker Swarm |
Separate networks also protect: if the database is only in the network `back`, the web server in `front` can't even see it.
```run Separated on purpose
docker network create front
docker network create back
docker run -d --name db --network back redis:8-alpine
docker run -d --name api --network front redis:8-alpine
docker run --rm --network front redis:8-alpine redis-cli -h db ping
docker network connect back api
docker exec api redis-cli -h db ping
```
~ “In a user-defined bridge network containers find each other by name. -p is only for the way from the host. localhost in a container means the container itself, and the app must listen on 0.0.0.0. I put databases into a network of their own and don't publish them.”
```task n1 | `api` can't find `db`. Create a network `back` and put both running containers into it, so that `api` finds `db` by name. Don't create new containers.
hint: docker network create, then docker network connect NETWORK CONTAINER, twice.
given: docker run -d --name db redis:8-alpine ;; docker run -d --name api redis:8-alpine
then: docker exec api redis-cli -h db ping
sol:
docker network create back
docker network connect back db
docker network connect back api
```
```task n2 | Port 8080 of your computer is already taken by another program. Start `shop:1` as `web`, so that it can be reached on `localhost:3000`.
hint: Only the left number changes.
given: docker run -d --name other -p 8080:80 nginx:1.29-alpine
then: sleep 1 ;; curl -s localhost:3000/health
sol:
docker run -d --name web -p 3000:8080 shop:1
```
```quiz App and database run in two containers in the same network. The database container is called `db`. Which address does the app use?
* `db:5432` | The name, and the port inside the container. No -p needed.
- `localhost:5432` | This is the app's own container.
- the IP address from docker inspect | It works, until the container is created again and gets another address.
```
?* How do two containers talk to each other?
In the same user-defined network, by name and the inner port. In the default bridge names don't work.
?* What does `-p 8080:80` mean?
Port 8080 of the host leads to port 80 of the container.
?* Why can't my container reach the database on `localhost`?
In the container localhost is the container itself. Use the name of the other container, or `host.docker.internal` for a program on the host.
? What is the difference between `EXPOSE` and `-p`?
EXPOSE is a note in the image. `-p` really opens a port on the host.
? Which network drivers do you know?
bridge, host, none, overlay. Also macvlan, where the container gets its own address in the local network.
? The app says it is running, but the port gives `connection reset`. What do you check?
Whether it listens on 0.0.0.0 and not on 127.0.0.1, and whether the inner port is right.
?+ How does publishing a port work under the hood?
Docker creates a virtual cable between the container and a bridge, and rules in the firewall (iptables or nftables) that redirect packets. So Docker ports can also go past a simple firewall like ufw.
?+ How do you protect a database container?
A network of its own, no published port, a password, and only the services that need it are in this network.

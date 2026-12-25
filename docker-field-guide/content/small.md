= You bake a cake for a party. You don't take the oven, the mixer and the flour along. You take only the cake. A **multi-stage build** does the same: one stage is the kitchen, the other is the plate. Only the plate is shipped.
## Why small?
Smaller images are fetched faster, so a new server is ready sooner. And what isn't there can't be attacked: without a shell, a compiler and 400 packages there are fewer security holes to fix.
```run Three times the same Node
docker pull -q node:26
docker pull -q node:26-slim
docker images node
```
| Base | What is in it | Watch out |
|---|---|---|
| `node:26` | Debian with compilers and much more | comfortable, but big |
| `node:26-slim` | Debian with only what is needed | a good default |
| `node:26-alpine` | Alpine Linux, very small | another C library (**musl**): some native modules need care |
| distroless, hardened | only the runtime, no shell | looking inside needs other tricks |
| `scratch` | nothing at all | for a single finished binary, for example from Go |
Docker has given away its **Hardened Images** for free since December 2025: small, without root, and with a list of ingredients.
## Kitchen and plate
```run Multi-stage build
=== Dockerfile
FROM node:26-alpine AS kitchen
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=kitchen /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]
=== run
docker build -t plate .
docker build -q --target kitchen -t kitchen .
docker run --rm kitchen ls node_modules
docker run --rm plate ls node_modules
docker images plate
docker images kitchen
```
The kitchen has TypeScript and the sources. The plate has only the finished program and what it needs to run. `COPY --from` carries it over. Steps 2 and 3 of the plate are missing in the list, because they are the same as in the kitchen. Docker does such steps only once. `--target` stops at a certain stage, for example for tests.
@demo stages
## Not as root
Without `USER`, the program in the container is **root**. If somebody breaks in, they can change everything in the container, and with a hole in the kernel perhaps more. So use a normal user:
```run A normal user can't break much
docker run --rm shop:1 whoami
docker run --rm shop:1 sh -c 'echo hacked > /app/server.js'
docker run --rm --user root shop:1 whoami
docker run --rm --read-only shop:1 sh -c 'echo x > /tmp/x'
```
The Node images bring the user `node`. Elsewhere you create one with `adduser`. If the app has to write into a folder, give it only this folder: `COPY --chown=node`, or `RUN mkdir data && chown node data` before `USER node`.
## Secrets while building
Sometimes the build needs a token, for example for a private package registry. With `ARG` or `COPY` it would stay in the image. With a **secret mount** it is only there during this one step:
```run There, and gone again
=== token.txt
abc123
=== Dockerfile
FROM busybox:1.37
RUN --mount=type=secret,id=token sh -c 'wc -c < /run/secrets/token > /length.txt'
=== run
docker build -q -t safe --secret id=token,src=token.txt .
docker run --rm safe cat /length.txt
docker run --rm safe ls /run/secrets
docker history safe --format '{{.CreatedBy}}' | grep -c abc123
```
## Checklist for a good image
- a fixed version of the base, not `latest`
- multi-stage, only what is needed for running
- `USER` that isn't root
- no secrets in layers, `ENV` or `ARG`
- `.dockerignore`
- scan regularly (`docker scout`, Trivy, Grype) and **build again** often, so that fixes of the base arrive
- if possible, start it with `--read-only` and without extra rights (`--cap-drop ALL`)
~ “I build in stages: a big one for compiling, a small one for running. I start from slim or a hardened image, run as a normal user, mount secrets only for the build, and scan. That makes deployments quicker and leaves less to attack.”
```task m1 | The image `app` carries TypeScript around, although only `dist` is needed. Make two stages: the first called `build` as it is now, the second from `node:26-alpine` with only `/app/dist` and nothing else in `/app`.
hint: FROM … AS build, then a second FROM, WORKDIR /app and COPY --from=build /app/dist ./dist.
state: then
start:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build
CMD ["node", "dist/server.js"]
=== run
docker build -t app .
then: docker run --rm app ls ;; docker run --rm app ls dist ;; docker run -d --name x1 -p 9000:8080 app | wc -l ;; sleep 1 ;; curl -s localhost:9000/health
sol:
=== Dockerfile
FROM node:26-alpine AS build
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build
FROM node:26-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
CMD ["node", "dist/server.js"]
=== run
docker build -t app .
```
```task m2 | `/visit` counts visitors in the file `/app/data/visits`. As user `node` it isn't allowed to write there. Fix the Dockerfile, but the program must still not run as root. Build it as `counter`.
hint: Create the folder and give it to node, before the line USER node.
state: then
start:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.js .
RUN mkdir data
ENV DATA_FILE=/app/data/visits
USER node
CMD ["node", "server.js"]
=== run
docker build -t counter .
docker run -d --name try -p 8080:8080 counter
sleep 1
curl -s localhost:8080/visit
then: docker run -d --name x1 -p 9000:8080 counter | wc -l ;; sleep 1 ;; docker exec x1 whoami ;; curl -s localhost:9000/visit ;; curl -s localhost:9000/visit ;; docker run --rm counter sh -c 'echo x > /app/server.js' 2>&1 | grep -c denied
sol:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.js .
RUN mkdir data && chown node data
ENV DATA_FILE=/app/data/visits
USER node
CMD ["node", "server.js"]
=== run
docker build -t counter .
```
```quiz Your image has no shell. `docker exec app sh` fails. Is this a mistake?
* No, this is wanted | Less to attack. For looking inside use docker debug, or docker cp and the logs.
- Yes, every image needs a shell | A program doesn't need one.
- Yes, the build was broken off | Distroless images are made like this.
```
?* What is a multi-stage build?
Several `FROM` in one Dockerfile. In the first stage you compile, in the last you copy only the result. Compilers and sources don't get into the final image.
?* How do you make an image smaller?
Smaller base, multi-stage, no development dependencies, clean up in the same RUN, .dockerignore.
?* Why shouldn't a container run as root?
If somebody breaks in, they would have all rights in the container, and a hole in the kernel or a mounted folder would reach the host. A normal user limits the damage.
?* How do you use a secret in a build?
`RUN --mount=type=secret`. It is only there for this step. Not with ARG, ENV or COPY, because these stay in the layers or in the history.
? Alpine or slim?
Alpine is smaller but uses musl instead of glibc. That can cause trouble with native modules. Slim is a safe default.
? What is a distroless image?
Only the runtime and its libraries, without a shell and package manager.
? How do security fixes get into your images?
Only by building again with a new base. So build and scan regularly, even if your code doesn't change.
?+ What is an SBOM?
A list of all ingredients of the image. If a library gets a hole, you find out quickly which images contain it.
?+ What do capabilities do?
They split up the power of root. `--cap-drop ALL` takes everything away, and you give back only what is needed.

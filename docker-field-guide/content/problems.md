= You know the single notes. Now you play a whole song. First tasks in which several things come together, then questions as they are asked in interviews: “How would you build this?”
## Mixed tasks
Each task stands alone. The page starts with a clean computer every time.
```task x1 | Shop and cache with plain Docker: a network `net`, in it `cache` (`redis:8-alpine`, data in the volume `cache-data` at `/data`), and `web` (`shop:1`) reachable on port 8080. `cache` must not be reachable from outside. Both should come back by themselves after a crash (`unless-stopped`).
hint: docker network create, then twice docker run -d with --name, --network, --restart. Only web gets -p.
sol:
docker network create net
docker run -d --name cache --network net --restart unless-stopped -v cache-data:/data redis:8-alpine
docker run -d --name web --network net --restart unless-stopped -p 8080:8080 shop:1
```
```task x2 | Improve this Dockerfile: libraries from the cache if only the code changes, no development libraries, not as root, and it should react to `docker stop`. Build it as `best`.
hint: First COPY package*.json, then npm ci --omit=dev, then the code. USER node. The form with square brackets for CMD.
state: then
start:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY . .
RUN npm ci
CMD node server.js && echo done
=== run
docker build -t best .
then: echo "// new" >> server.js ;; docker build -t best . | grep "npm ci" | grep -c CACHED ;; docker run --rm best ls node_modules ;; docker run --rm best whoami ;; docker run -d --name x1 best | wc -l ;; sleep 1 ;; docker stop x1 ;; docker inspect x1 -f '{{.State.ExitCode}}'
sol:
=== Dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "server.js"]
=== run
docker build -t best .
```
```task x3 | Bring the shop properly into the cluster, all in `app.yaml`: Deployment `shop` with 3 replicas of `shop:1`, readiness probe on `/ready` (port 8080), request 100m CPU and 64Mi memory, memory limit 64Mi, and a Service `shop` on port 80.
hint: Two objects, separated by ---. Service: port 80, targetPort 8080.
state: then
start:
=== app.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
=== run
kubectl apply -f app.yaml
then: kubectl rollout status deployment/shop --timeout=60s | tail -1 ;; sleep 2 ;; kubectl exec deploy/shop -- wget -T 3 -qO- http://shop/health ;; kubectl get deployment shop -o jsonpath='{.status.readyReplicas} {.spec.template.spec.containers[0].resources}' ;; kubectl get deployment shop -o jsonpath='{.spec.template.spec.containers[0].readinessProbe.httpGet.path}'
sol:
=== app.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }
          resources:
            requests: { cpu: 100m, memory: 64Mi }
            limits: { memory: 64Mi }
---
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector: { app: shop }
  ports:
    - port: 80
      targetPort: 8080
=== run
kubectl apply -f app.yaml
```
```task x4 | Blue-green: the Service `shop` leads to the pods with `version: blue`. Next to them `green` with the new version is already running. Turn the switch to green.
hint: The switch is the selector of the Service: kubectl set selector service shop app=shop,version=green
state: then
given: kubectl run blue --image=shop:1 --labels=app=shop,version=blue ;; kubectl run green --image=shop:2 --labels=app=shop,version=green ;; kubectl expose pod blue --name=shop --port=80 --target-port=8080 ;; kubectl wait --for=condition=Ready pod/blue pod/green
then: sleep 2 ;; kubectl exec blue -- wget -qO- http://shop | cut -c1-17 ;; kubectl get pods -o name
sol:
kubectl set selector service shop app=shop,version=green
```
```task x5 | Every night at 3 o'clock a report should be written: a CronJob `report` with `busybox:1.37` that prints `report done`. If the last run is still going, no new one may start.
hint: concurrencyPolicy: Forbid. Schedule: minute hour day month weekday.
start:
=== report.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: report
spec:
=== run
kubectl apply -f report.yaml
sol:
=== report.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: report
spec:
  schedule: "0 3 * * *"
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: report
              image: busybox:1.37
              command: [echo, "report done"]
=== run
kubectl apply -f report.yaml
```
## How to answer a design question
1. **Ask first**: how many visitors, how much downtime is allowed, where is the data, how big is the team?
2. **Draw the way of a request**: DNS, load balancer, Ingress or Gateway, Service, pods, database.
3. **Then the bad days**: a pod dies, a node dies, a bad version, ten times the visitors.
4. **Name the price**: what gets more complicated, what costs more? When would you do it more simply?
## Design: a shop for ten times the visitors on sale day
@fig sale
“The web part has no state, sessions lie in Redis. So I can add pods. An **HPA** with a target of 60 % CPU, and a **Cluster Autoscaler** for the nodes. Both need minutes, so before the sale I raise the minimum. Readiness probes keep new pods out until they are warm. The **database** is the real bottleneck: a cache in front, a limit on connections, and slow things such as emails go into a queue. Spread over three zones, and a disruption budget.”
## Design: updates without anybody noticing
“Rolling update with `maxUnavailable: 0`, a readiness probe that is honest, a preStop wait, and a clean end on SIGTERM. Database changes in two steps: first add, both versions run, later remove. For risky changes a canary with 5 %, and automatically back if errors rise.”
## Design: from one server to Kubernetes, yes or no?
“First: is it worth it? For three services and two people I'd stay with Compose or a platform. If yes: put everything into images, settings out of the image, logs to standard output, health pages. Then move the parts without state first. The database stays outside for the time being, managed. Everything as YAML in git, brought in by Argo CD or Flux (**GitOps**).”
@demo ideas
?* How would you run a web app on Kubernetes for production?
Deployment with several replicas over several zones, probes, requests and limits, HPA, disruption budget, Service and Ingress or Gateway, settings from ConfigMap and Secret, database managed outside, logs and metrics, changes through git.
?* How do you bring a change from the laptop to production?
Commit, the build server tests, builds an image with the commit as its tag, scans it, pushes it to the registry. Then the new tag goes into the YAML in git, and the cluster takes it over with a rolling update.
?* Your cluster costs too much. Where do you look?
Requests that are much higher than the real use, nodes half empty, test environments at night, cheap spot machines for work that may be interrupted.
? What is GitOps?
The desired state lies in git. A program in the cluster (Argo CD, Flux) compares and adjusts. Going back means undoing a commit.
? One big cluster or many small ones?
One is cheaper and simpler. Several separate better: production from test, regions, customers. Many teams have at least two.
? What does a service mesh do?
It puts a proxy between all services: encryption, retries, shares, measuring. Useful with many services, too much for a few.
? How do you collect logs?
Apps write to standard output. A DaemonSet on every node collects them and sends them to a central store. Not to files in the container.
?+ How do you update the cluster itself?
First read what falls away, then the control plane, then the nodes: new nodes beside the old ones, drain the old ones. One minor version at a time.
?+ A region fails. What now?
Decide beforehand: how long may it take, how much data may be lost? A second cluster in another region, data copied over, DNS switches. And practise it.

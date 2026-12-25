= You call the pizza shop. If nobody ever picks up, somebody should go and wake them. If they say “the oven is still cold”, don't wake anybody, just don't send customers yet. **Alive** and **ready** are two different questions.
## Three questions
| Probe | Question | If the answer is no |
|---|---|---|
| **liveness** | Is the process stuck for good? | container is **restarted** |
| **readiness** | Can you take requests now? | pod comes **off the list** of the Service, no restart |
| **startup** | Have you finished starting? | the other two wait. If it takes too long: restart |
Without probes Kubernetes believes: “the process is running, so all is well.” A web server that only answers with errors would stay.
@demo asks
## Ready? The door stays closed until then
```run Slow to start
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 1
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
          env:
            - { name: BOOT, value: "8" }
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }
            periodSeconds: 2
=== run
kubectl apply -f shop.yaml
kubectl expose deployment shop --port=80 --target-port=8080
sleep 4
kubectl get pods --no-headers | grep -o "0/1 *Running"
kubectl describe service shop | grep Endpoints
kubectl rollout status deployment/shop
kubectl get pods --no-headers | grep -o "1/1 *Running"
```
The pod is `Running`, but `0/1` ready, and the Service has no endpoint. After 8 seconds it opens.
## Alive? Otherwise restart
```run The app is sick
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  containers:
    - name: shop
      image: shop:1
      livenessProbe:
        httpGet: { path: /health, port: 8080 }
        periodSeconds: 2
        failureThreshold: 3
=== run
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- wget -qO- localhost:8080/sick
sleep 12
kubectl get pod shop
kubectl events | grep -o "Liveness probe failed.*" | head -1
kubectl exec shop -- wget -qO- localhost:8080/health
```
Three failures, two seconds apart, then a restart. Now it is healthy again.
## The trap that brings down everything
Suppose `/health` also asks the database. The database is slow for a minute. All copies of your app say “I am sick”. Kubernetes restarts **all of them at the same time**. Now the database gets hundreds of new connections at once, and nothing works any more. A small problem has become a big one.
> **Liveness asks only about yourself**, never about others. Whether the database is there belongs, if at all, into readiness. If in doubt, leave the liveness probe out: if the process crashes, it is restarted anyway.
The second trap: a slow start. If the liveness probe is too impatient, it kills the app before it has finished starting, again and again. This is what the **startup probe** is for: `failureThreshold: 30` with `periodSeconds: 10` gives five minutes.
## A clean goodbye
On every update pods go. How does nobody notice?
1. The pod is marked for deletion. **At the same time** two things start:
2. it is taken off the list of the Services, and
3. the container gets **SIGTERM** (if there is a `preStop` hook, first that).
4. After `terminationGracePeriodSeconds` (30) comes SIGKILL.
Steps 2 and 3 run side by side. So for a moment requests can still arrive while the app is already closing. The remedy is a short wait:
```run First wait, then stop
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  terminationGracePeriodSeconds: 40
  containers:
    - name: shop
      image: shop:1
      lifecycle:
        preStop:
          exec: { command: [sleep, "5"] }
=== run
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl delete pod shop --wait=false
sleep 2
kubectl get pod shop --no-headers
kubectl exec shop -- wget -qO- localhost:8080/health
kubectl wait --for=delete pod/shop --timeout=60s
kubectl get pods
```
During these five seconds the pod is `Terminating`, but still answers. Meanwhile the news gets around. After that the app gets SIGTERM and finishes the open requests.
@demo leave
~ “Readiness decides about traffic, liveness about a restart, startup protects slow starts. Liveness never checks dependencies, otherwise everything restarts at once. For no downtime I also need a preStop wait and a clean end on SIGTERM.”
```task h1 | Give the Deployment a readiness probe that asks `/ready` on port 8080, every 2 seconds.
hint: readinessProbe with httpGet and periodSeconds, on the same level as image.
start:
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 2
  selector:
    matchLabels: { app: shop }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: shop:1
=== run
kubectl apply -f shop.yaml
sol:
=== shop.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 2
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
            periodSeconds: 2
=== run
kubectl apply -f shop.yaml
```
```task h2 | This app needs 20 seconds to start, but the liveness probe kills it before that, again and again. Add a startup probe that gives it 60 seconds. Leave the liveness probe as it is.
hint: startupProbe with the same httpGet, for example periodSeconds: 2 and failureThreshold: 30.
state: then
start:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: slow
spec:
  containers:
    - name: slow
      image: shop:1
      env:
        - { name: BOOT, value: "20" }
      livenessProbe:
        httpGet: { path: /ready, port: 8080 }
        periodSeconds: 2
        failureThreshold: 3
=== run
kubectl apply -f pod.yaml
sleep 15
kubectl get pod slow
then: sleep 40 ;; kubectl exec slow -- wget -qO- localhost:8080/ready ;; kubectl get pod slow --no-headers | grep -c "1/1 *Running *0" ;; kubectl get pod slow -o jsonpath='{.spec.containers[0].livenessProbe.periodSeconds}'
sol:
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: slow
spec:
  containers:
    - name: slow
      image: shop:1
      env:
        - { name: BOOT, value: "20" }
      startupProbe:
        httpGet: { path: /ready, port: 8080 }
        periodSeconds: 2
        failureThreshold: 30
      livenessProbe:
        httpGet: { path: /ready, port: 8080 }
        periodSeconds: 2
        failureThreshold: 3
=== run
kubectl apply -f pod.yaml
```
```quiz The database is down for two minutes. What should your liveness probe say?
* “I am alive” | A restart of your app doesn't heal the database.
- “I am sick”, so that everything starts fresh | Then all copies restart together and storm the database.
- Nothing, it should wait | A probe that gets no answer counts as failed.
```
?* What is the difference between liveness and readiness?
Liveness fails: the container is restarted. Readiness fails: the pod gets no traffic, but goes on running and can come back.
?* What is a startup probe for?
For apps that start slowly. As long as it hasn't succeeded, the other probes wait.
?* Should a health check test the database?
Not in liveness, otherwise all copies restart when the database is slow. In readiness only with care: then all go off the list, and nobody can show even an error page.
?* What happens when a pod is deleted?
Taken off the Services and, at the same time, preStop and SIGTERM. After the grace period (30 seconds) SIGKILL. A preStop wait covers the moment until all know about it.
? How do you update without losing requests?
Several replicas, readiness, preStop wait, finish on SIGTERM, enough grace period.
? What kinds of probes are there?
HTTP, TCP, gRPC, or a command in the container.
? The pod is `Running` but `0/1`. What does that mean?
The readiness probe fails (or the startup probe hasn't succeeded yet). `kubectl describe pod` shows the answer.
? Why does my app restart again and again without an error in the log?
Often an impatient liveness probe. In the events you find `Liveness probe failed` and `Killing`.
?+ Why isn't all traffic gone at once when a pod ends?
Removing it from the EndpointSlice has to reach every node and every load balancer. This takes moments, sometimes seconds.

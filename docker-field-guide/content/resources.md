= You **book** a table for four. The restaurant keeps it free, even if only two come. That is a **request**. And at the buffet a sign says: “at most three plates each”. That is a **limit**. Booking and eating are two different things.
## Request and limit
| | Request | Limit |
|---|---|---|
| Who reads it? | the **scheduler**, when choosing a node | the **kernel**, while running |
| Meaning | “I need at least this, keep it free” | “never more than this” |
| CPU too much | – | is **slowed down** (throttling) |
| Memory too much | – | is **killed** (OOMKilled) |
CPU is counted in cores: `500m` is half a core. Memory in bytes: `256Mi`. Memory can't be slowed down. What is occupied is occupied. This is why too much memory ends so hard.
```run Book too much
kubectl create deployment big --image=shop:1 --replicas=3
kubectl set resources deployment/big --requests=cpu=1500m,memory=256Mi
sleep 8
kubectl get pods --no-headers | grep -c Pending
kubectl get events | grep -o "Insufficient cpu" | head -1
```
Each worker has 2 CPUs. Per node only one pod of 1.5 fits. The rest waits as `Pending`, although the machines are doing **nothing**. For the scheduler only the bookings count.
@demo seats
## Eat too much
```run OOMKilled
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: hungry
spec:
  containers:
    - name: shop
      image: shop:1
      env:
        - { name: EAT_MB, value: "300" }
      resources:
        requests: { memory: 64Mi }
        limits: { memory: 128Mi }
=== run
kubectl apply -f pod.yaml
sleep 10
kubectl get pod hungry -o jsonpath='{.status.containerStatuses[0].lastState.terminated.reason} {.status.containerStatuses[0].lastState.terminated.exitCode}'
```
**OOM** means “out of memory”. The exit code is 137 again: SIGKILL. What to do? First look at how much the app really needs. If it is growing without end, it is a leak, and a higher limit only delays the end.
! For Java and Node, the program must know the limit. Modern Java sees the memory of the container and takes a quarter of it for the heap. You usually set `-XX:MaxRAMPercentage=75`. Leave room: besides the heap there are threads, buffers and more.
## Which numbers do I take?
- **Memory**: request = limit is the safe way. Then nobody can take it away from you.
- **CPU**: always a request. Many teams leave the CPU limit out, because it slows down even if the machine has nothing to do. If several customers share a cluster, a limit is fair.
- **Measure** instead of guessing: `kubectl top pod`, better a graph over weeks.
```run What is booked, what is used?
kubectl create deployment shop --image=shop:1
kubectl set resources deployment/shop --requests=cpu=100m,memory=64Mi --limits=memory=64Mi
kubectl rollout status deployment/shop
kubectl get pods -o jsonpath='{.items[0].spec.containers[0].resources}'
kubectl get pods -o jsonpath='{.items[0].status.qosClass}'
```
## Who goes first if memory runs short?
If a **node** runs out of memory, the kubelet has to throw somebody out (**eviction**). The order comes from the quality of service, the **QoS class**:
| Class | When | Goes |
|---|---|---|
| `BestEffort` | nothing given | first |
| `Burstable` | something given | then, those above their request first |
| `Guaranteed` | request = limit, for CPU and memory, in every container | last |
## Automatic scaling
**HPA** (Horizontal Pod Autoscaler) changes the number of pods. Every 15 seconds it calculates:
wanted = current × (measured ÷ target), rounded up
With 3 pods at 90 % and a target of 60 % that is 3 × 90 ÷ 60 = 4.5, so 5 pods.
@demo scale
! The percentages refer to the **request**. Without a request for CPU the HPA can't calculate.
| Tool | Changes | Good for |
|---|---|---|
| **HPA** | number of pods | web servers without state |
| **VPA** | requests of the pods | finding good numbers |
| **Cluster Autoscaler**, Karpenter | number of nodes | when pods wait as Pending |
| **KEDA** | number, by events, also down to 0 | queues, Kafka |
Since version 1.35 the CPU and memory of a running pod can be changed for good **without a restart** (in-place resize).
~ “Requests are for the scheduler, limits for the kernel. Too much CPU is slowed down, too much memory is killed with 137. From both comes the QoS class. The HPA calculates with the request, so it has to be right.”
```task r1 | Give the container in the Deployment a request of 100m CPU and 128Mi memory, and a memory limit of 128Mi. No CPU limit.
hint: resources with requests and limits, on the same level as image. Or kubectl set resources.
start:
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
=== run
kubectl apply -f shop.yaml
sol:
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
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits: { memory: 128Mi }
=== run
kubectl apply -f shop.yaml
```
```task r2 | Not all four pods of `shop` find a place. The app really needs only 200m CPU. Correct it, so that all four run.
hint: kubectl set resources deployment/shop --requests=cpu=…
state: then
given: kubectl create deployment shop --image=shop:1 --replicas=4 ;; kubectl set resources deployment/shop --requests=cpu=1200m ;; sleep 5
start:
kubectl get pods
then: kubectl rollout status deployment/shop --timeout=90s | tail -1 ;; sleep 3 ;; kubectl get deployment shop -o jsonpath='{.status.readyReplicas} {.spec.template.spec.containers[0].resources.requests.cpu}'
sol:
kubectl set resources deployment/shop --requests=cpu=200m
```
```quiz The nodes are only 10 % busy, but new pods stay `Pending` with `Insufficient cpu`. Why?
* The requests have booked everything | The scheduler counts bookings, not real use. Lower the requests.
- The limits are too low | The scheduler doesn't look at limits.
- The HPA is switched off | It only changes the number.
```
?* What is the difference between requests and limits?
The request is reserved and decides where the pod fits. The limit is the upper border while running.
?* What happens when a container needs more than its limit?
CPU: it is slowed down. Memory: the kernel kills it, `OOMKilled`, exit code 137, then restart.
?* What are the QoS classes?
Guaranteed (request = limit for everything), Burstable (partly), BestEffort (nothing). If the node runs out of memory, BestEffort goes first.
?* How does the Horizontal Pod Autoscaler work?
It measures, for example, CPU compared with the request, and adjusts the number of replicas so that the average hits the target.
? A pod is OOMKilled. What do you do?
Look at the use over time. Too tight: raise the limit. Growing without end: look for the leak. With Java or Node check the heap settings.
? Should you set CPU limits?
Requests always. Limits only if you have a reason, such as several customers, because they also slow down when the machine is free.
? What do `ResourceQuota` and `LimitRange` do?
A quota limits what a whole namespace may use. A LimitRange gives default values and borders per container.
? The HPA shows `<unknown>`. Why?
The metrics server is missing, or the pods have no request.
?+ How do you scale by the length of a queue?
With KEDA or an external metric. CPU doesn't say much there, because waiting costs no CPU.
?+ Can you use HPA and VPA together?
Not both for CPU or memory, because they work against each other. HPA by another metric and VPA for memory is possible.

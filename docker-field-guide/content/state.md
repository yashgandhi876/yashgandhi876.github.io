= In a big office most people take any free desk. But the accountant has a fixed room, a name on the door and a locked cupboard. Web servers are the first kind, databases the second. Kubernetes has a different worker for each.
## Storage: order and delivery
A pod shouldn't have to know whose disk it is. So there are two papers:
- **PersistentVolumeClaim (PVC)**: the order. “I need 1 GB.”
- **PersistentVolume (PV)**: the real disk behind it.
A **StorageClass** is the supplier: it creates the disk by itself as soon as an order comes.
```run Data survives the pod
=== claim.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: numbers
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests: { storage: 1Gi }
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  securityContext: { runAsUser: 0 }
  volumes:
    - name: data
      persistentVolumeClaim: { claimName: numbers }
  containers:
    - name: shop
      image: shop:1
      env:
        - { name: DATA_FILE, value: /data/visits }
      volumeMounts:
        - { name: data, mountPath: /data }
=== run
kubectl apply -f claim.yaml
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop --timeout=120s
kubectl exec shop -- wget -qO- localhost:8080/visit
kubectl exec shop -- wget -qO- localhost:8080/visit
kubectl delete pod shop
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- wget -qO- localhost:8080/visit
kubectl get pvc numbers -o jsonpath='{.status.phase}'
```
| Access mode | Who may mount it for writing |
|---|---|
| `ReadWriteOnce` (RWO) | one **node** (several pods on it are possible) |
| `ReadWriteOncePod` | really only one pod |
| `ReadWriteMany` (RWX) | many nodes. Needs network storage such as NFS or EFS. |
| `ReadOnlyMany` | many, only for reading |
! What happens to the disk when the PVC is deleted, the **reclaim policy** says. With automatically created disks it is usually `Delete`: the data are gone. For important data set `Retain`.
## StatefulSet: with a name on the door
```run Fixed names, one after the other
=== db.yaml
apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector: { app: db }
  ports: [{ port: 6379 }]
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 3
  selector:
    matchLabels: { app: db }
  template:
    metadata:
      labels: { app: db }
    spec:
      containers:
        - name: redis
          image: redis:8-alpine
=== run
kubectl apply -f db.yaml
kubectl rollout status statefulset/db
kubectl get pods -o name
kubectl exec db-1 -- redis-cli set tea 20
kubectl exec db-0 -- redis-cli -h db-1.db get tea
kubectl delete pod db-1
kubectl rollout status statefulset/db
kubectl get pods -o name
```
| | Deployment | StatefulSet |
|---|---|---|
| Names | random, `shop-7d9f…-x2k4p` | fixed, `db-0`, `db-1` |
| Order | all at once | one after the other, and back down in reverse |
| Storage | all share the same claim | **each its own** (`volumeClaimTemplates`) |
| Address | one for all | each pod its own: `db-1.db` |
| For | web servers, workers | databases, Kafka, Elasticsearch |
@demo desks
> A StatefulSet gives names, order and disks. It does **not** know how to copy a database or choose a new leader. This knowledge is in an **operator**, a controller for a certain program. Or you take a managed database from the cloud. Often that is the wisest.
## DaemonSet: one on every floor
One pod on **every** node: for collecting logs, measuring, networks. If a node is added, it gets one by itself.
```run One per node
=== agent.yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: agent
spec:
  selector:
    matchLabels: { app: agent }
  template:
    metadata:
      labels: { app: agent }
    spec:
      containers:
        - name: agent
          image: busybox:1.37
          command: [sleep, "3600"]
=== run
kubectl apply -f agent.yaml
kubectl rollout status daemonset/agent
kubectl get pods -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort
```
On `control` none is running, because of the taint. Real agents bring a toleration.
## Job and CronJob: work that ends
A Deployment would restart a finished program again and again. A **Job** wants the opposite: run until it has **succeeded**, then stop.
```run Once, and until it works
=== job.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: report
spec:
  completions: 3
  parallelism: 3
  backoffLimit: 4
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: report
          image: busybox:1.37
          command: [sh, -c, "echo report written"]
=== run
kubectl apply -f job.yaml
kubectl wait --for=condition=Complete job/report
kubectl get job report -o jsonpath='{.status.succeeded}'
kubectl logs -l job-name=report
```
A **CronJob** creates a Job on a schedule: `0 2 * * *` is every night at 2.
```page Every minute
kubectl create cronjob tick --image=busybox:1.37 --schedule='*/1 * * * *' -- echo tick
sleep 150
kubectl get jobs
```
! A CronJob can very rarely run twice, or not at all. So the work must be **idempotent**: running it twice does no harm. `concurrencyPolicy: Forbid` stops a new run from starting while the last one is still going.
~ “Deployment for apps without state, StatefulSet for fixed names and own disks, DaemonSet for one per node, Job for work that ends, CronJob on a schedule. Storage comes through a PVC, the StorageClass creates the disk.”
```task st1 | Order 2Gi of storage with the claim `cache-data`, and let the pod `cache` (`redis:8-alpine`) use it at `/data`.
hint: PersistentVolumeClaim with accessModes and resources.requests.storage. In the pod: volumes and volumeMounts.
start:
=== all.yaml
apiVersion: v1
kind: Pod
metadata:
  name: cache
spec:
  containers:
    - name: cache
      image: redis:8-alpine
=== run
kubectl apply -f all.yaml
sol:
=== all.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: cache-data
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests: { storage: 2Gi }
---
apiVersion: v1
kind: Pod
metadata:
  name: cache
spec:
  volumes:
    - name: data
      persistentVolumeClaim: { claimName: cache-data }
  containers:
    - name: cache
      image: redis:8-alpine
      volumeMounts:
        - { name: data, mountPath: /data }
=== run
kubectl apply -f all.yaml
```
```task st2 | Create a Job `import` that runs once with `busybox:1.37` and prints `42 rows`. Wait until it is finished.
hint: kubectl create job NAME --image=… -- echo …, then kubectl wait --for=condition=Complete.
then: kubectl logs job/import
sol:
kubectl create job import --image=busybox:1.37 -- echo "42 rows"
kubectl wait --for=condition=Complete job/import
```
```quiz You want three copies of a database, each with its own disk. What do you take?
* StatefulSet with volumeClaimTemplates | Each gets a fixed name and its own claim, and finds it again after a restart.
- Deployment with a PVC | All three would share the same disk.
- DaemonSet | It runs one per node, without own claims.
```
?* What is the difference between a Deployment and a StatefulSet?
Deployment: interchangeable pods, random names. StatefulSet: fixed names, fixed order, each its own storage and its own DNS name.
?* What are PV, PVC and StorageClass?
PVC is the request of the app, PV the real storage, StorageClass the description of how it is created automatically.
?* When do you use a DaemonSet?
If one pod is needed on every node: logs, metrics, network, storage drivers.
?* What is the difference between a Job and a Deployment?
A Job ends when the work is done, and repeats only after errors. A Deployment keeps programs running for ever.
? Does the data stay when a StatefulSet is deleted?
Yes, by default the claims stay. You delete them yourself, or set `persistentVolumeClaimRetentionPolicy`.
? What does ReadWriteOnce mean?
One node may mount it for writing. Several pods on the same node are possible. Only one pod: ReadWriteOncePod.
? A PVC stays `Pending`. Why?
No StorageClass, no fitting volume, or `WaitForFirstConsumer`: then it only waits until a pod uses it, and that is normal.
? Would you run databases in Kubernetes?
Possible with a good operator, backups and experience. Without this team knowledge, a managed database is safer.
?+ What is an operator?
A controller with its own object types (CRDs) that knows how to run a certain program: backups, updates, change of leader.
?+ A pod with a RWO disk hangs after its node failed. Why?
The disk still counts as attached to the old node. Only when that is cleared up may another node take it, so that never two write.

Read this the evening before.
## The big picture
- A container is an **isolated process** on a shared kernel. Namespaces: what it sees. Cgroups: how much it may use.
- An image is a stack of **read-only layers**. The container adds a thin writable one that disappears with it.
- Kubernetes compares **wish and reality** all the time and does only the difference.
- Pods are disposable. Names, data and settings live outside of them.
## Docker in short
| Pair | Difference |
|---|---|
| Image / container | template / running instance |
| `RUN` / `CMD` | while building / when starting |
| `CMD` / `ENTRYPOINT` | replaced by arguments / arguments are appended |
| `ARG` / `ENV` | only while building / also while running |
| `COPY` / `ADD` | only copies / also fetches and unpacks |
| `EXPOSE` / `-p` | a note / really opens the port |
| Volume / bind mount | Docker manages it / a folder of yours |
| `compose down` / `down -v` | keeps the data / deletes the data |
- Dockerfile: what changes seldom at the top. Dependencies first, then the code.
- Good image: multi-stage, small base, fixed version, not root, no secrets, `.dockerignore`.
- `docker stop`: SIGTERM to process 1, 10 seconds, SIGKILL.
- `localhost` in a container is the container itself. Listen on `0.0.0.0`.
## Which object for what?
| I need … | Object |
|---|---|
| an app without state, with updates | Deployment |
| fixed names and own disks | StatefulSet |
| one per node | DaemonSet |
| work that ends, or on a schedule | Job, CronJob |
| a fixed name for changing pods | Service |
| an entrance for HTTP | Ingress or Gateway API |
| settings, sensitive settings | ConfigMap, Secret |
| storage | PersistentVolumeClaim |
| more pods under load | HorizontalPodAutoscaler |
| enough pods during maintenance | PodDisruptionBudget |
| rights towards the API | Role, RoleBinding, ServiceAccount |
| rules between pods | NetworkPolicy |
## Who does what?
API server: the only counter. etcd: memory. Scheduler: picks the node. Controllers: wish = reality? kubelet: starts containers on its node. kube-proxy: the way from Service to pod.
## Pairs in Kubernetes
| Pair | Difference |
|---|---|
| Liveness / readiness | restart / no traffic |
| Request / limit | for the scheduler / for the kernel |
| CPU / memory above the limit | slowed down / killed |
| Taint / node selector | the node refuses / the pod wishes |
| ConfigMap as environment / as a file | needs a new pod / changes by itself |
| `cordon` / `drain` | nobody new / also empty it |
| Role / ClusterRole | one namespace / the whole cluster |
## What do I see, where do I look?
| Status | Cause | Look at |
|---|---|---|
| `Pending` | no node fits, volume missing | events in `describe` |
| `ImagePullBackOff` | name, tag, access | events |
| `CreateContainerConfigError` | ConfigMap or Secret missing | events |
| `CrashLoopBackOff` | the program ends | `logs --previous`, exit code |
| `OOMKilled`, 137 | too much memory | use over time |
| `Running` but `0/1` | readiness probe | events, logs |
| Service silent | labels, `targetPort`, policy | endpoints |
## Numbers
| What | How much |
|---|---|
| `docker stop` waits | 10 seconds |
| Kubernetes grace period | 30 seconds |
| Crash back-off | 10 s, doubled, up to 5 minutes |
| `maxSurge`, `maxUnavailable` | 25 % each |
| NodePort | 30000 to 32767 |
| ConfigMap, Secret | at most 1 MB |
| Old versions kept | 10 |
| HPA looks | every 15 seconds |
## If you say only one thing about it
- **Zero downtime:** several replicas, readiness, `maxUnavailable: 0`, preStop wait, clean end on SIGTERM.
- **Secrets:** base64 is no encryption. RBAC, encryption in etcd, an external vault.
- **Database in Kubernetes:** possible with an operator, often a managed one is wiser.
- **When not Kubernetes:** few services, small team, one machine is enough.

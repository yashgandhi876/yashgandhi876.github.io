= In an office building there are floors for each firm, key cards that open only certain doors, and a rule about who may phone whom. Kubernetes has all three: **namespaces**, **RBAC** and **network policies**. But at the beginning, all doors are open.
## Namespaces: floors
```run A floor of its own
kubectl create namespace team-a
kubectl create deployment shop --image=shop:1 -n team-a
kubectl rollout status deployment/shop -n team-a
kubectl get pods
kubectl get deployments -n team-a --no-headers | cut -c1-10
kubectl delete namespace team-a
```
Names only have to be unique within a namespace. You can give out rights and quotas for each. And by deleting it you clear up everything in it, so be careful.
! A namespace is **not a wall in the network**. A pod in `team-a` can reach every pod in `team-b`, until you forbid it.
## RBAC: who may do what?
**RBAC** means “rights by role”. Three pieces:
| Piece | Says |
|---|---|
| **Role** | *what* may be done: verbs on things, in one namespace |
| **ServiceAccount**, user or group | *who* |
| **RoleBinding** | connects the two |
```run May read, may not delete
kubectl create serviceaccount viewer
kubectl create role see-pods --verb=get,list --resource=pods
kubectl create rolebinding viewer-sees --role=see-pods --serviceaccount=default:viewer
kubectl auth can-i list pods --as=system:serviceaccount:default:viewer
kubectl auth can-i delete pods --as=system:serviceaccount:default:viewer
kubectl get secrets --as=system:serviceaccount:default:viewer
```
There are only permissions. No “forbidden”. What isn't allowed is not possible.
**ClusterRole** and **ClusterRoleBinding** hold for the whole cluster, for example for nodes, which don't belong to any namespace.
> Give your app its own ServiceAccount, with only what it needs. Most apps never talk to the API server. Then set `automountServiceAccountToken: false`, and there is no key in the pod at all.
@demo keys
## NetworkPolicy: who may talk to whom?
Without a rule everybody may talk to everybody. As soon as **one** policy selects a pod, only what is listed is allowed for it.
```run Only the shop may ask the cache
=== wall.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: cache-wall
spec:
  podSelector:
    matchLabels: { app: cache }
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels: { app: shop }
      ports:
        - port: 6379
=== run
kubectl run cache --image=redis:8-alpine --labels=app=cache --port=6379
kubectl expose pod cache --port=6379
kubectl run shop --image=redis:8-alpine --labels=app=shop
kubectl run spy --image=redis:8-alpine --labels=app=spy
kubectl wait --for=condition=Ready pod/cache pod/shop pod/spy
kubectl exec spy -- redis-cli -h cache ping
kubectl apply -f wall.yaml
sleep 5
kubectl exec shop -- redis-cli -h cache ping
kubectl exec spy -- redis-cli -h cache ping
```
This cluster refuses at once. With other network plugins the caller waits in vain until it gives up. A good beginning: a policy for the whole namespace that forbids everything (`podSelector: {}`), then allow single ways.
! NetworkPolicies are carried out by the **network plugin**. Calico and Cilium can do it. With a plugin that can't, the policy lies there and does nothing, without a warning. So test it.
## Put the pod on a short leash
The **securityContext** says how little the process may do:
```run Not root, no writing
=== pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: shop
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
  containers:
    - name: shop
      image: shop:1
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: { drop: [ALL] }
=== run
kubectl apply -f pod.yaml
kubectl wait --for=condition=Ready pod/shop
kubectl exec shop -- whoami
kubectl exec shop -- sh -c 'echo x > /tmp/x'
```
So that everybody does it, there are the **Pod Security Standards**: `privileged`, `baseline`, `restricted`. A label on the namespace is enough, and the API server refuses pods that don't comply. For your own rules (“only images from our registry”) there are Kyverno and OPA Gatekeeper.
## Checklist
- RBAC with as few rights as possible, nobody works daily as `cluster-admin`
- namespaces with quotas and the standard `restricted`
- network: first everything closed, then open single ways
- Secrets encrypted and from a vault
- small, scanned images, signed if possible
- keep the cluster up to date: there are about three versions a year, and each is looked after for about 14 months
~ “RBAC: Role says what, ServiceAccount who, RoleBinding connects them, and there are only permissions. NetworkPolicies select pods and allow single ways. Namespaces separate names and rights, not the network. And pods run without root.”
```task sa1 | The ServiceAccount `robot` in the namespace `default` should be allowed to read and list Deployments (`get`, `list`), nothing else. Call the role `reader` and the binding `robot-reads`.
hint: kubectl create role … --verb=… --resource=…, then rolebinding with --role and --serviceaccount=default:robot.
given: kubectl create serviceaccount robot
then: kubectl auth can-i list deployments --as=system:serviceaccount:default:robot ;; kubectl auth can-i delete deployments --as=system:serviceaccount:default:robot
sol:
kubectl create role reader --verb=get,list --resource=deployments
kubectl create rolebinding robot-reads --role=reader --serviceaccount=default:robot
```
```task sa2 | Close the namespace: write a NetworkPolicy `closed` that forbids all incoming traffic for **all** pods in `default`.
hint: podSelector: {} means all. policyTypes: [Ingress] without any ingress rule allows nothing.
start:
=== closed.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: closed
spec:
=== run
kubectl apply -f closed.yaml
sol:
=== closed.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: closed
spec:
  podSelector: {}
  policyTypes: [Ingress]
=== run
kubectl apply -f closed.yaml
```
```quiz Team A and team B each have a namespace. Can a pod of A reach a pod of B?
* Yes, unless a NetworkPolicy forbids it | Namespaces separate names, rights and quotas, not the network.
- No, namespaces are separated | A widespread mistake.
- Only with a ClusterRole | RBAC is about the API server, not about traffic between pods.
```
?* How does RBAC work?
A Role lists verbs on resources. A RoleBinding gives it to users, groups or ServiceAccounts. There are only permissions, no prohibitions. ClusterRole for the whole cluster.
?* What is a ServiceAccount?
The identity of a pod towards the API server. Every pod has one, `default` if you say nothing.
?* What does a NetworkPolicy do?
It allows only certain traffic for selected pods. Without a policy everything is open. The network plugin has to support it.
?* What are namespaces for?
Order, own names, rights and quotas per team or environment. They don't separate the network by themselves.
? How do you prevent containers from running as root?
`runAsNonRoot` in the securityContext, `USER` in the image, and the standard `restricted` for the namespace.
? What is the difference between a Role and a ClusterRole?
A Role holds in one namespace. A ClusterRole everywhere, also for things without a namespace such as nodes. It can also be bound to a single namespace with a RoleBinding.
? What does `kubectl auth can-i` do?
It answers whether you, or with `--as` somebody else, may do something.
? What is an admission controller?
It checks or changes objects after login and rights, before they are stored. Pod Security, Kyverno and quotas work like this.
?+ How does a pod get rights in AWS without a key?
Its ServiceAccount is connected with an IAM role (EKS Pod Identity or IRSA). It gets keys that expire after a short time.
?+ How would you separate customers strictly?
Namespaces with RBAC, quotas and policies are soft. For strangers: own node pools with gVisor or Kata, or a cluster for each.

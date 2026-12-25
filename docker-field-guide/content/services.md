= People in a team change, but the phone number of the office stays. Whoever is free picks up. Pods come and go, and each has a new address every time. A **Service** is the phone number that stays.
## One name for many pods
```run Three pods, one address
kubectl create deployment shop --image=shop:1 --replicas=3
kubectl expose deployment shop --port=80 --target-port=8080
kubectl rollout status deployment/shop
kubectl get service shop
kubectl exec deploy/shop -- sh -c 'for i in 1 2 3 4 5 6; do wget -qO- http://shop; done' | cut -c1-20
kubectl get endpointslices -l kubernetes.io/service-name=shop -o name | wc -l
```
`port` is the number that others dial. `targetPort` is the port in the container. The Service has a fixed address, the **ClusterIP**, and a name.
How does it know its pods? By **labels**. Every pod that carries `app=shop` and is **ready** gets onto the list, the **EndpointSlice**. Nobody types in addresses.
@demo phone
## Names in the cluster
| From where | Name |
|---|---|
| same namespace | `shop` |
| another namespace | `shop.NAMESPACE` |
| in full | `shop.NAMESPACE.svc.cluster.local` |
An address in the settings of your app thus simply reads `http://shop`.
## The most frequent mistake
```run A Service that finds nobody
=== svc.yaml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector:
    app: shopp
  ports:
    - port: 80
      targetPort: 8080
=== run
kubectl create deployment shop --image=shop:1
kubectl rollout status deployment/shop
kubectl apply -f svc.yaml
kubectl describe service shop | grep -E "Selector|Endpoints"
kubectl get pods --show-labels --no-headers | grep -o "app=shop"
```
There is one `p` too many. No error, no warning, just an empty list. So the first look for “Service doesn't answer” is always: **does it have endpoints?**
## The kinds of Service
| Type | Reachable from | For |
|---|---|---|
| `ClusterIP` | only inside the cluster | normal, for everything internal |
| `NodePort` | port 30000 to 32767 on **every** node | tests, own load balancers |
| `LoadBalancer` | from the internet, the cloud provides an address | one single service to the outside |
| `ExternalName` | only another name in DNS | a database outside of the cluster |
They build on each other: a LoadBalancer has a NodePort, and that has a ClusterIP.
A Service with `clusterIP: None` is **headless**. It has no address of its own, and DNS returns the addresses of all pods. You need this for databases, where one certain pod is meant.
```run Open to the outside through a NodePort
kubectl create deployment shop --image=shop:1
kubectl expose deployment shop --type=NodePort --port=8080
kubectl rollout status deployment/shop
kubectl get service shop -o jsonpath='{.spec.type} {.spec.ports[0].port}'
```
For a quick look from your laptop there is `kubectl port-forward service/shop 8080:80`. That is a tunnel for you alone, not for visitors.
## Ingress: one door for many
A cloud load balancer for each service would be expensive. **Ingress** is one doorman for all. He looks at the host and the path of the address, and leads to the right Service. He also takes care of HTTPS.
```page One door, two services
=== door.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: door
spec:
  ingressClassName: traefik
  rules:
    - host: shop.example
      http:
        paths:
          - path: /static
            pathType: Prefix
            backend: { service: { name: files, port: { number: 80 } } }
          - path: /
            pathType: Prefix
            backend: { service: { name: shop, port: { number: 80 } } }
=== run
kubectl create deployment shop --image=shop:1
kubectl expose deployment shop --port=80 --target-port=8080
kubectl create deployment files --image=nginx:1.29-alpine
kubectl expose deployment files --port=80
kubectl apply -f door.yaml
kubectl rollout status deployment/shop
kubectl rollout status deployment/files
curl -s http://shop.example/ | cut -c1-17
curl -s -o /dev/null -w '%{http_code}' http://shop.example/static/x
```
! The Ingress object alone does nothing. You need a program that reads it, an **ingress controller**: Traefik, HAProxy, or the one of your cloud. The best-known one, **ingress-nginx**, was retired in March 2026. It still runs, but gets no more security fixes.
The Kubernetes project recommends the **Gateway API** for new things. It splits the work: the platform team owns the `Gateway` (door, certificate), the app team its `HTTPRoute` (which path leads to me?). It can also share out by percent, for a canary. Ingress stays, but gets no new features.
~ “A Service gives a changing group of pods a fixed name and address. It selects by labels, and only ready pods are on the list. ClusterIP inside, LoadBalancer or an Ingress to the outside. If it doesn't answer, I check the endpoints first.”
```task se1 | Give the Deployment `shop` a Service with the same name. Others should reach it on port 80. The app listens on 8080.
hint: kubectl expose deployment … --port --target-port
given: kubectl create deployment shop --image=shop:1 --replicas=2 ;; kubectl rollout status deployment/shop
then: kubectl exec deploy/shop -- wget -qO- http://shop/health
sol:
kubectl expose deployment shop --port=80 --target-port=8080
```
```task se2 | The Service `shop` doesn't answer, although the pod is running. There are two mistakes in it. Find and correct them.
hint: First compare the selector with kubectl get pods --show-labels. Then ask yourself on which port the app listens.
state: then
given: kubectl create deployment shop --image=shop:1 ;; kubectl rollout status deployment/shop
start:
=== svc.yaml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector:
    app: store
  ports:
    - port: 80
      targetPort: 80
=== run
kubectl apply -f svc.yaml
kubectl describe service shop
then: sleep 2 ;; kubectl exec deploy/shop -- wget -qO- http://shop/health ;; kubectl get deploy shop -o jsonpath='{.spec.template.metadata.labels.app}'
sol:
=== svc.yaml
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector:
    app: shop
  ports:
    - port: 80
      targetPort: 8080
=== run
kubectl apply -f svc.yaml
```
```quiz A pod is running, but not ready. Does it get requests through the Service?
* No | Only ready pods are on the list of endpoints.
- Yes, Running is enough | Running only says that the process exists.
- Only every second one | The Service leaves it out completely.
```
?* What is a Service for?
Pods change and get new addresses. The Service has a fixed name and address and shares out to the ready pods with the right labels.
?* What is the difference between ClusterIP, NodePort and LoadBalancer?
ClusterIP only inside. NodePort opens a high port on every node. LoadBalancer gets an external address from the cloud. Each builds on the one before.
?* What is an Ingress, and how does it differ from a Service?
A Service leads to pods, by address and port. An Ingress leads HTTP requests by host and path to Services, with one entrance and HTTPS for many. It needs a controller.
?* A Service doesn't answer. How do you search?
Endpoints there? If not: labels and readiness. If yes: is targetPort right, does the app listen on 0.0.0.0, does a NetworkPolicy block?
? What is the difference between `port`, `targetPort` and `nodePort`?
port: of the Service. targetPort: in the container. nodePort: on every node.
? What is a headless Service?
`clusterIP: None`. DNS returns the addresses of the pods directly. With a StatefulSet every pod gets its own name.
? How do pods find a Service?
Through the DNS of the cluster (CoreDNS): `name`, or `name.namespace`.
? What is the Gateway API?
The successor to Ingress: Gateway and HTTPRoute separated by role, with shares, headers and more protocols.
?+ Why isn't the load shared out evenly with gRPC or keep-alive?
The Service chooses per connection, not per request. A long connection always stays with the same pod. A proxy or service mesh shares out per request.
?+ Can you ping the ClusterIP?
Usually not. It is no machine but a rule in the network for certain ports. Test with the port.

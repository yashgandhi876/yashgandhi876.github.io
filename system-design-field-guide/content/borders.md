= Two families share a garden. If the fence runs right through the vegetable bed, they argue every day. If it runs between bed and lawn, they get on well. Cutting a system is like this: put the fence where few things have to go over it.

## One word, two meanings

Ask the sales team what a “product” is: name, picture, price. Ask the warehouse: weight, shelf, number of pieces. Both are right. If you force them into one big `Product` with 80 fields, each change in one team breaks the other.

**Domain-driven design** (DDD) calls this a **bounded context**: an area in which each word has exactly one meaning. Inside, everybody speaks the same language, also in the code. Between two areas you translate.

```sys Three areas, three pictures of the same product. Only the id is shared. | Catalogue, warehouse and billing each have their own class for the product with different fields. They share only the product id.
a 0,0 class Product (shop) | id, name, picture, price | show()
b 1,0 class Item (warehouse) | productId, shelf, weight, pieces | take(count)
c 2,0 class Line (billing) | productId, text, tax | amount()
a > b : same id
b > c : same id
```

> This is the best place to cut: along the areas in which people use words differently. “Orders”, “warehouse” and “billing” are good services. “Database layer” and “helpers” are bad ones.

## A test for a good border

- **What changes together stays together.** Does a normal wish need changes in one service or in four?
- **Few talks over the fence.** If A asks B a hundred times per request, they are one thing.
- **Everyone owns their data.** Nobody else reads or writes these tables.
- **One team, one owner.** A service that belongs to everybody belongs to nobody.

```sort cut | Good border or bad border?
A service “Payments” with all rules about paying => Good | One area, one language, one team.
A service “Validation” that checks the inputs of all others => Bad | Each new field in any service needs a change there too.
A service for each table in the database => Bad | Nearly every action needs several of them at once.
A service “Notifications” that sends email, SMS and push => Good | It has its own rules, and others only say “tell Rhea that …”.
Two services that write to the same `users` table => Bad | Neither can change the table without the other.
```

## A database for each service

The hardest rule, and the most important one. If two services share tables, they are one service with two addresses. But how do you get data that belongs to somebody else?

| Way | How | Price |
|---|---|---|
| Ask | Call the API of the owner | If it is down, you have a problem too |
| Keep a copy | Listen to its events, and store the few fields that you need | It is a moment old |
| Put it together at the top | A gateway or a special service asks both and joins | More calls per page |

An example: the order stores the name and the price of the product **as they were when it was bought**. This is no dirty copy. It is a fact of its own: this is what the customer saw and paid.

## The door: gateway and BFF

With twelve services, a phone shouldn't have to know twelve addresses. An **API gateway** stands in front. It checks the login, limits, and passes on.

If phone and website need very different data, each can get its own small front service: a **backend for frontend** (BFF). The one for the phone sends little data in one go.

! Keep business rules out of the gateway. Otherwise it becomes the new monolith that every team has to change.

## How do they find each other?

Servers come and go, and their addresses change. **Service discovery** is a list of who is alive and where. In Kubernetes it is built in: you call a name, and the network finds a healthy copy.

A **service mesh** goes one step further. A small helper program (sidecar) next to each service does encryption, timeouts, retries and measuring, so that not every team has to build this again. It pays off with dozens of services, and not with four.

## From old to new: the strangler fig

A strangler fig is a plant that grows around an old tree, until one day the tree isn't needed any more. You can replace an old system the same way. Not in one night, but piece by piece.

```sys Step by step the new service takes over. The old system gets smaller and smaller. | A router stands before the old system. Orders already go to the new service, everything else still goes to the old one.
u 0,1 client Users
r 1,1 edge Router / decides by path
n 2,0 app New: orders
o 2,2 out Old system / the rest
u > r
r > n : /orders
r > o : all else
```

```order strangle | You want to take the invoices out of an old monolith. Which order?
Put a router in front that still sends everything to the old system | Nothing changes for the users, but now you can steer.
Inside the monolith, collect all invoice code behind one interface | First clean the border while it is still cheap.
Build the new service and copy the data over | Keep the copy up to date while both exist.
Send a small part of the traffic to the new service and compare | You find differences before all users do.
Send everything to the new service | The way back is still open.
Delete the old code and the old tables | If you skip this step, you look after two systems for ever.
```

The great rewrite, where everything is new on day X, fails often: for months nobody sees any benefit, and the old system keeps changing in the meantime.

```quiz The order page needs the customer's name. Customers belong to another service. What is a good way?
* The order service keeps its own small copy of the names, updated by events | The page works even if the customer service is down. A new name shows up a moment later.
- Read the `customers` table directly, it's the quickest | Then the other team can never change its table again.
- Move customers and orders into one database for all | That is the shared database, and with it the end of the border.
```

?* How do you decide where to cut services?
Along the areas of the business, where words have one meaning and which change together: orders, payments, warehouse. Each owns its data and one team. If two services always change or fail together, the cut is wrong.

?* What is a bounded context?
An area in which each word has exactly one meaning, and a model that fits it. “Product” in the shop is something else than in the warehouse. Contexts are good candidates for modules or services.

?* Why should each service have its own database?
So that a team can change its tables without asking others, and one service can't disturb another. The price: no joins and no simple transactions between them.

?* What is an API gateway good for?
One address for all clients. It checks the login, limits requests, ends encryption, routes to the services and can join answers. Business rules don't belong there.

? What is the strangler fig pattern?
Replacing an old system bit by bit: a router in front, one function after the other goes to new services, until nothing is left of the old one. At each step you can go back.

? What is a BFF?
A backend for frontend: a small service for one kind of client, such as the phone app. It collects exactly the data that this client needs, in one call.

? What does service discovery do?
It knows which copies of a service are alive and at which address. Callers use a name. Kubernetes does this with services and DNS.

?+ When does a service mesh pay off?
With many services in several languages, when each would otherwise need its own solution for encryption, retries and measuring. For a few services it is more work than help.

?+ How do you show a list with data from three services?
Let a BFF or the gateway ask all three at the same time and join, or build a read model that listens to events of all three. The second is quicker to read, but a moment old.

Read this the evening before.
## The big picture
- The **container** creates your objects (beans) and connects them. You only say what you need, best in the constructor.
- **Boot** adds starters, auto-configuration and a built-in server. Your own bean always wins over the automatic one.
- `@Transactional`, `@Async`, `@Cacheable`, `@PreAuthorize`: a **proxy** at the door. A call inside the same class goes past it.
- **Hibernate** watches managed objects and writes the differences at the end of the transaction.
## Pairs that get mixed up
| Pair | Difference |
|---|---|
| Spring / Spring Boot | the toolbox / the toolbox, set up |
| `@Component` / `@Bean` | on your class / on a method that builds something |
| `@Primary` / `@Qualifier` | the default / exactly this one, wins |
| singleton / prototype | one for all / a new one each time |
| filter / interceptor | before Spring MVC / knows the method |
| JPA / Hibernate | the rules / the program |
| `persist` / `merge` | new object / copies a detached one, returns another |
| flush / commit | SQL is sent / it is final |
| `REMOVE` / `orphanRemoval` | parent deleted / also when taken from the list |
| `Page` / `Slice` | with a total, extra count / only “is there more?” |
| 401 / 403 | who are you? / you may not |
| optimistic / pessimistic | notice conflicts / lock before |
## Rules worth knowing by heart
- Rollback: on `RuntimeException` and `Error`. **Not** on checked exceptions, unless `rollbackFor`.
- `REQUIRED` joins. `REQUIRES_NEW` opens its own transaction and needs a second connection.
- To-many is lazy, to-one is eager by default. Make all of them lazy.
- N+1: `join fetch`, `@EntityGraph`, a projection, or batch fetching.
- The side with the foreign key is the owner. `mappedBy` only looks.
- A managed entity needs no `save`.
- `IDENTITY` prevents batch inserts, `SEQUENCE` allows them.
- Passwords: BCrypt or Argon2. JWT in a header: no CSRF needed.
- Entities never go out as JSON. Use DTOs.
## If something is broken
| You see | Think of |
|---|---|
| `NoSuchBeanDefinitionException` | annotation, package, profile |
| `NoUniqueBeanDefinitionException` | `@Primary`, `@Qualifier` |
| `LazyInitializationException` | loaded after the transaction ended |
| `UnexpectedRollbackException` | exception swallowed inside the same transaction |
| `ObjectOptimisticLockingFailureException` | somebody was faster, repeat or 409 |
| `@Transactional` does nothing | inner call, checked exception, `new` |
| Connection timeout from the pool | held too long, not too few |
## Three answers in one breath
~ "Auto-configuration is a list of configuration classes with conditions. Is the class there, is the bean missing, is the setting on? What fits is created, and it steps back as soon as I define my own bean."
~ "N+1 means one query for the list and one more per row for a lazy relation. I see it in the SQL log and repair it with a fetch join or a projection."
~ "Optimistic locking has a version column. The update says where version equals the old one. If no row fits, somebody was faster, and I repeat or report a conflict."

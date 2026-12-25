= At an airport there are two checks. First: who are you? You show your passport. Then: may you enter here? For that you need a boarding pass for this gate. The first is called **authentication**, the second **authorization**. A passport alone doesn't get you on the plane.

## The filter chain

Spring Security stands **before** your controllers. It is a row of [filters](layers.html), each with a small job. A request that isn't allowed never reaches your code.

@demo chain

As soon as the starter is in the project, **everything** is locked. You then say what may be open. That is the right order: whoever forgets something has a closed door and not an open one.

```run Three doors
@Configuration
class SecurityConfig {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http
      .csrf(c -> c.disable())                              // see further down
      .authorizeHttpRequests(a -> a
        .requestMatchers("/menu").permitAll()
        .requestMatchers("/admin/**").hasRole("ADMIN")
        .anyRequest().authenticated())
      .httpBasic(Customizer.withDefaults())
      .build();
  }
  @Bean UserDetailsService users(PasswordEncoder enc) {
    return new InMemoryUserDetailsManager(
      User.withUsername("asha").password(enc.encode("tea")).roles("USER").build(),
      User.withUsername("boss").password(enc.encode("salt")).roles("ADMIN").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@RestController class C {
  @GetMapping("/menu")        String menu()                { return "tea, salt"; }
  @GetMapping("/me")          String me(Authentication who) { return "you are " + who.getName(); }
  @GetMapping("/admin/money") String money()               { return "a lot"; }
}
=== run
GET /menu
GET /me
asha:wrong@ GET /me
asha:tea@ GET /me
asha:tea@ GET /admin/money
boss:salt@ GET /admin/money
```

- **401 Unauthorized**: I don't know who you are.
- **403 Forbidden**: I know you, but you may not.

! The rules are read from top to bottom, and the **first** fitting one wins. `anyRequest()` always comes last.

## Passwords

A password is never stored. Not even encrypted, because what is encrypted can be decrypted. Store a **hash**: a one-way street. At login you hash again and compare.

```run A hash with salt
@Configuration class Enc {
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
void demo(PasswordEncoder enc) {
  String one = enc.encode("tea");
  String two = enc.encode("tea");
  System.out.println("same text, same hash?  " + one.equals(two));
  System.out.println("does tea fit?          " + enc.matches("tea", one));
  System.out.println("does coffee fit?       " + enc.matches("coffee", one));
}
```

The same password twice, two different hashes. BCrypt mixes in something random, the **salt**. So an attacker can't use prepared lists. And BCrypt is **slow on purpose**: you don't notice a tenth of a second at login, but somebody who wants to try a billion passwords does.

## Who is asking?

After the check the user is kept in the `SecurityContext`, for this one request, tied to the thread. You get it as a parameter `Authentication`, or anywhere through `SecurityContextHolder`. Tied to the thread also means: in an `@Async` method it is missing.

## Rules at the method

Addresses alone aren't enough. "Asha may see **her own** orders" doesn't fit into an address rule. This is what method security is for:

```run Only your own things
@Configuration
@EnableMethodSecurity
class SecurityConfig {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .httpBasic(Customizer.withDefaults()).build();
  }
  @Bean UserDetailsService users(PasswordEncoder enc) {
    return new InMemoryUserDetailsManager(
      User.withUsername("asha").password(enc.encode("tea")).roles("USER").build(),
      User.withUsername("boss").password(enc.encode("salt")).roles("ADMIN").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@Service class Orders {
  @PreAuthorize("#owner == authentication.name or hasRole('ADMIN')")
  String of(String owner) { return "orders of " + owner; }
}
@RestController class C {
  private final Orders orders;
  C(Orders orders) { this.orders = orders; }
  @GetMapping("/orders/{owner}") String of(@PathVariable String owner) { return orders.of(owner); }
}
=== run
asha:tea@ GET /orders/asha
asha:tea@ GET /orders/ben
boss:salt@ GET /orders/ben
```

If you forget this check, anybody who is logged in can simply change the number in the address and read the data of others. This hole is called **IDOR** or broken access control. In the OWASP list of the most common web weaknesses it stands in first place.

`@PreAuthorize` works through a [proxy](aop.html). So the inner-call trap is here, too, and here it is a security hole.

## Session or token?

| | Session with cookie | Token (JWT) |
|---|---|---|
| Where is the state? | on the server | in the token itself |
| Log out | delete the session, done | hard, the token stays valid until it ends |
| Several servers | need a shared store | each can check it alone |
| Fits | websites with a login | APIs, apps, many services |

With tokens your app is a **resource server**: it only checks the signature. Login is done by somebody else, for example Keycloak, with OAuth 2 and OpenID Connect. How a token is built and what can go wrong is in the [JWT guide](https://yashgandhi.app/jwt-field-guide/).

## CSRF and CORS

Two short names that are always mixed up.

**CSRF** is an attack. You are logged in at your bank. You open a bad page. It secretly sends a form to your bank, and the browser adds your cookie by itself. Protection: a secret value that only the real page knows. Spring Security does this by default for everything that changes data. If the login travels **not** in a cookie but in a header, the attack isn't possible, and you may switch the protection off.

**CORS** isn't an attack, but a rule of the browser: a page from `a.com` may not read answers from `b.com`, unless `b.com` allows it. If your Angular app runs under a different address than the API, you allow exactly this address.

@demo csrf

```quiz Your API is used only with a token in the `Authorization` header, never with cookies. Do you need CSRF protection?
* No | Right. The browser doesn't add this header by itself, so a foreign page can't misuse it.
- Yes, always | It is needed where the browser sends the login by itself: cookies and basic login.
- Only for GET | GET must never change anything, so it isn't protected anyway.
```

```task z1 | `/prices` should be open to all. Everything under `/stock/` is only for the role `STAFF`. For the rest you need to be logged in.
hint: Three lines: requestMatchers("/prices").permitAll(), requestMatchers("/stock/**").hasRole("STAFF"), anyRequest().authenticated()
start:
@Configuration class Sec {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http
      .authorizeHttpRequests(a -> a
        .anyRequest().permitAll())
      .httpBasic(Customizer.withDefaults()).build();
  }
  @Bean UserDetailsService users(PasswordEncoder e) {
    return new InMemoryUserDetailsManager(
      User.withUsername("asha").password(e.encode("pw")).roles("USER").build(),
      User.withUsername("ben").password(e.encode("pw")).roles("STAFF").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@RestController class C {
  @GetMapping("/prices") String prices() { return "prices"; }
  @GetMapping("/stock/tea") String stock() { return "stock"; }
  @GetMapping("/cart") String cart() { return "cart"; }
}
sol:
@Configuration class Sec {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http
      .authorizeHttpRequests(a -> a
        .requestMatchers("/prices").permitAll()
        .requestMatchers("/stock/**").hasRole("STAFF")
        .anyRequest().authenticated())
      .httpBasic(Customizer.withDefaults()).build();
  }
  @Bean UserDetailsService users(PasswordEncoder e) {
    return new InMemoryUserDetailsManager(
      User.withUsername("asha").password(e.encode("pw")).roles("USER").build(),
      User.withUsername("ben").password(e.encode("pw")).roles("STAFF").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@RestController class C {
  @GetMapping("/prices") String prices() { return "prices"; }
  @GetMapping("/stock/tea") String stock() { return "stock"; }
  @GetMapping("/cart") String cart() { return "cart"; }
}
check:
=== run
GET /prices
GET /cart
asha:pw@ GET /cart
asha:pw@ GET /stock/tea
ben:pw@ GET /stock/tea
```

```task z2 | Everybody who is logged in can read all letters. Allow it only for the receiver, that is, when `owner` is the logged-in name. Use method security.
hint: @EnableMethodSecurity on the configuration, and @PreAuthorize("#owner == authentication.name") on the method.
start:
@Configuration class Sec {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .httpBasic(Customizer.withDefaults()).build();
  }
  @Bean UserDetailsService users(PasswordEncoder e) {
    return new InMemoryUserDetailsManager(User.withUsername("asha").password(e.encode("pw")).roles("USER").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@Service class Letters {
  String read(String owner) { return "a letter for " + owner; }
}
@RestController class C {
  private final Letters letters;
  C(Letters letters) { this.letters = letters; }
  @GetMapping("/letters/{owner}") String read(@PathVariable String owner) { return letters.read(owner); }
}
sol:
@Configuration @EnableMethodSecurity class Sec {
  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .httpBasic(Customizer.withDefaults()).build();
  }
  @Bean UserDetailsService users(PasswordEncoder e) {
    return new InMemoryUserDetailsManager(User.withUsername("asha").password(e.encode("pw")).roles("USER").build());
  }
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }
}
@Service class Letters {
  @PreAuthorize("#owner == authentication.name")
  String read(String owner) { return "a letter for " + owner; }
}
@RestController class C {
  private final Letters letters;
  C(Letters letters) { this.letters = letters; }
  @GetMapping("/letters/{owner}") String read(@PathVariable String owner) { return letters.read(owner); }
}
check:
=== run
asha:pw@ GET /letters/asha
asha:pw@ GET /letters/ben
```

?* What is the difference between authentication and authorization?
Authentication finds out who you are, for example with a password or a token. If it fails: 401. Authorization decides what you may do. If it fails: 403.

?* How does Spring Security work inside?
As a chain of servlet filters in front of the DispatcherServlet. They read the login, ask the `AuthenticationManager`, store the result in the `SecurityContext`, and at the end the `AuthorizationFilter` checks the rules. Method security works in addition with proxies.

?* How do you store passwords?
Only as a slow hash with salt: BCrypt, Argon2 or scrypt, through a `PasswordEncoder`. Never in plain text, never encrypted so that it can be reversed, and never with a fast hash such as SHA-256 alone.

?* How do you secure a REST API with JWT?
As an OAuth 2 resource server: the filter reads the token from the header, checks signature, expiry and issuer, and makes roles out of the claims. No session, CSRF off, HTTPS always. Short lifetime, plus a refresh token.

? What is CSRF, and when may you switch the protection off?
A foreign page makes the browser of a logged-in user send a request, and the cookie goes along by itself. If the API doesn't use cookies or another login that the browser adds by itself, the protection isn't needed.

? What is CORS?
A rule in the browser. JavaScript from one origin may read answers of another origin only if that one allows it with headers. It protects users in the browser, not the server. curl doesn't care about it.

? `hasRole("ADMIN")` or `hasAuthority("ROLE_ADMIN")`?
They mean the same. `hasRole` adds the prefix `ROLE_`. Roles are for groups of people, authorities can also be fine permissions, such as `book:write`.

?+ How do you prevent IDOR?
Check the ownership on every access, not only the login: in the query (`where id = :id and owner = :me`) or with `@PreAuthorize`. Ids that can't be guessed make it harder, but don't replace the check.

?+ 403 or 404 for somebody else's data?
403 is honest, but tells that the thing exists. For sensitive data 404 is better. Whatever you choose, do it the same way everywhere.

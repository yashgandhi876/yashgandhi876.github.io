= The same coffee machine stands in three offices. The machine is the same, but each one has another sticker: water hardness, language, price. Your program should be like that. One build for all, and the stickers are outside.

## Settings live outside of the code

Boot reads `application.yaml` (or `application.properties`, the same in another writing). With `@Value` you get one value:

```run One value
@Service
class Shop {
  @Value("${shop.name}") String name;
  @Value("${shop.max-items:10}") int max;      // 10 if nobody says something
}
void demo(Shop shop) {
  System.out.println(shop.name + ", up to " + shop.max + " items");
}
=== application.yaml
shop:
  name: Tea House
```

Without the part after `:`, a missing setting stops the start. That is good. An app that starts with a missing address causes trouble later, at a worse time.

## Many values that belong together

With five settings, `@Value` becomes messy. Better: one small class for the whole group.

```run A record for the group
@ConfigurationProperties("mail")
record MailSettings(String host, int port, Duration timeout, List<String> copyTo,
                    @DefaultValue("false") boolean secure) {}

void demo(MailSettings mail) {
  System.out.println(mail);
}
=== application.yaml
mail:
  host: mail.shop.com
  port: 25
  timeout: 5s
  copy-to:
    - boss@shop.com
    - log@shop.com
```

- Boot turns text into the right type: `5s` becomes a `Duration`, the list becomes a `List`.
- The writing is relaxed: `copy-to`, `copyTo` and `COPYTO` all fit the field `copyTo`.
- With `@Validated` you can check values at the start:

```run A wrong setting stops the start
@ConfigurationProperties("mail")
@Validated
record MailSettings(@NotBlank String host, @Min(1) int port) {}
=== application.yaml
mail:
  host: ""
  port: 25
```

In a real project Boot must know such classes. Put `@ConfigurationPropertiesScan` on the start class. (Our boxes do that.)

## Profiles: another sticker for each place

A **profile** is a name for a situation, for example `dev`, `test` or `prod`. The file `application-prod.yaml` is laid over the normal one if the profile `prod` is active.

```run Dev and prod
interface Sms { String send(); }
@Component @Profile("prod")  class RealSms implements Sms { public String send() { return "sent for real"; } }
@Component @Profile("!prod") class FakeSms implements Sms { public String send() { return "only printed"; } }

@Component class Info {
  Info(@Value("${db.host}") String host, @Value("${db.pool}") int pool, Sms sms) {
    System.out.println(host + ", pool " + pool + ", " + sms.send());
  }
}
=== application.yaml
db:
  host: localhost
  pool: 5
=== application-prod.yaml
db:
  host: db.shop.com
=== args
--spring.profiles.active=prod
```

Look at the pool: `application-prod.yaml` doesn't mention it, so the 5 of the normal file stays. Now press Edit and delete the last line.

## Who wins?

The same setting can stand in several places. The later one in this list wins:

@demo sources

```run The command line beats the file
void demo(Environment env) {
  System.out.println(env.getProperty("shop.name"));
}
=== application.yaml
shop:
  name: from the file
=== args
--shop.name=from-the-command-line
```

> The idea behind it: the closer to the running program, the stronger. A file inside of the jar is far away. An environment variable of the server is closer. An argument at the start is the closest.

Environment variables can't contain dots. So Boot translates: `SHOP_NAME` fits `shop.name`. This is how settings get into containers.

! Passwords don't belong in `application.yaml` in Git, not even in a private one. Give them as an environment variable, or from a secret store such as Vault or the one of your cloud.

```quiz `application.yaml` says port 8080, `application-prod.yaml` 8081, and the server has `SERVER_PORT=9000`. Profile `prod` is active. Which port?
* 9000 | Right. Environment variables stand above all files.
- 8081 | The profile file beats the normal file, but the environment variable beats both.
- 8080 | That is the weakest of the three.
```

```task c1 | Make a record `ShopSettings` for the group `shop` with `name`, `open` (a `boolean`) and `rounds` (an `int` that is `3` if nobody sets it).
hint: @ConfigurationProperties("shop") record ShopSettings(String name, boolean open, @DefaultValue("3") int rounds) {}
start:

=== application.yaml
shop:
  name: Corner
  open: true
sol:
@ConfigurationProperties("shop")
record ShopSettings(String name, boolean open, @DefaultValue("3") int rounds) {}
=== application.yaml
shop:
  name: Corner
  open: true
check:
void check(ShopSettings s) { System.out.println(s.name() + " " + s.open() + " " + s.rounds()); }
```

```task c2 | In the profile `test` the price list should come from `FixedPrices`, everywhere else from `LivePrices`.
hint: @Profile("test") and @Profile("!test")
test: has @Profile\("!test"\) | What should happen without the profile test?
start:
interface Prices { int tea(); }
@Component class LivePrices implements Prices { public int tea() { return 13; } }
@Component class FixedPrices implements Prices { public int tea() { return 10; } }
=== args
--spring.profiles.active=test
sol:
interface Prices { int tea(); }
@Component @Profile("!test") class LivePrices implements Prices { public int tea() { return 13; } }
@Component @Profile("test") class FixedPrices implements Prices { public int tea() { return 10; } }
=== args
--spring.profiles.active=test
check:
void check(Prices p) { System.out.println(p.tea()); }
```

?* `@Value` or `@ConfigurationProperties`?
`@Value` for a single value. `@ConfigurationProperties` for a group: it has types, relaxed names, validation, and it is easy to test, because it is a normal record. For more than two or three values I always take the second.

?* What are profiles?
Named sets of settings and beans, for example dev and prod. `application-prod.yaml` adds to or overrides the normal file. `@Profile("prod")` makes a bean exist only there. You activate one with `spring.profiles.active`.

?* In which order does Boot read settings?
From weak to strong: defaults in code, `application.yaml` in the jar, the profile file, the same files outside of the jar, environment variables, Java system properties, command line arguments. The stronger one overrides.

? How do you handle secrets?
Not in the repository. As an environment variable or a mounted file from the platform, or from a vault. Boot can import such sources with `spring.config.import`. I also make sure they don't appear in logs or in Actuator.

? What is the difference between `.properties` and `.yaml`?
Only the form. YAML shows groups by indentation and can hold several documents in one file. Properties are simple lines and harder to break. If both exist in the same place, `.properties` wins.

? One build or one build per environment?
One. The same jar goes from test to production, only the settings change. Otherwise you test something else than what you deliver.

?+ Can you change a setting without a restart?
Not by default, values are read at the start. Spring Cloud has `@RefreshScope` for it. Often a restart with rolling updates is simpler and safer. For switches that change often, a table or a feature flag service is better.

?+ Why does a typing mistake in `application.yaml` give no error?
Boot can't know if an unknown name belongs to someone else, so it ignores it. Validation with `@NotNull` helps, because then the correct name is missing. The configuration processor also gives your editor completion and warnings.

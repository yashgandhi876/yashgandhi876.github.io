= You move into a hotel room. There is a bed, a lamp, a towel. If you bring your own towel, the hotel takes theirs away. Auto-configuration works like this: Boot puts in the usual things, but yours always win.

## No magic, just conditions

Inside of Boot there are many ordinary `@Configuration` classes. Each one begins with a question:

- Is this **class** there? (`@ConditionalOnClass`) "Is a database library on the classpath?"
- Is this **bean** missing? (`@ConditionalOnMissingBean`) "Has the developer made one already?"
- Is this **setting** there? (`@ConditionalOnProperty`) "Did somebody switch it on?"

If all answers fit, the beans of the class are made. If not, the class is skipped.

@demo conditions

Let us build one ourselves. Nobody has made a `Greeting` here, so the default comes in:

```run The default comes in
class Greeting {
  final String text;
  Greeting(String text) { this.text = text; }
}

@Configuration
class GreetingAutoConfiguration {
  @Bean
  @ConditionalOnMissingBean
  @ConditionalOnProperty(name = "greeting.on", matchIfMissing = true)
  Greeting greeting(@Value("${greeting.text:Hello}") String text) {
    return new Greeting(text);
  }
}

void demo(ObjectProvider<Greeting> g) {
  System.out.println(g.stream().map(x -> x.text).toList());
}
=== application.yaml
greeting:
  text: Namaste
```

Press Edit and play with it:

- Write `on: false` below `greeting:` (with the same spaces). The bean is gone.
- Delete the whole `application.yaml` part. Now it says `Hello`.

And here somebody brings an own bean:

```run Yours wins
class Greeting {
  final String text;
  Greeting(String text) { this.text = text; }
}

@Configuration
class AppConfig {
  @Bean Greeting mine() { return new Greeting("I have my own"); }
}
@Configuration
class GreetingAutoConfiguration {
  @Bean @ConditionalOnMissingBean
  Greeting greeting() { return new Greeting("Hello"); }
}

void demo(ApplicationContext context) {
  System.out.println(context.getBeansOfType(Greeting.class).keySet());
}
```

> `@ConditionalOnMissingBean` only makes sense if the class is looked at **late**. Real auto-configuration classes run after all of your own classes. In your normal code the order isn't guaranteed, so keep this annotation for libraries.

## How Boot finds these classes

1. `@SpringBootApplication` contains `@EnableAutoConfiguration`.
2. Boot reads a list of class names. Every library may bring one, in the file `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`.
3. It throws out what you have excluded.
4. It checks the conditions of each one, and creates the beans of those that fit.

(Up to Boot 2.6 the list stood in `META-INF/spring.factories`. That is still in many old articles.)

@fig auto

## Looking inside

Something is set up and you don't know why? Start with `--debug`. Boot then prints a report: which classes fit, which ones didn't, and the reason for each.

```show A part of the report
Positive matches:
   DataSourceAutoConfiguration matched:
      - @ConditionalOnClass found required class 'javax.sql.DataSource'

Negative matches:
   RabbitAutoConfiguration:
      - @ConditionalOnClass did not find required class 'com.rabbitmq.client.Channel'
```

Three ways to change what Boot does, from gentle to strong:

1. **A setting**: `server.port: 9000`. Enough in most cases.
2. **An own bean**: write a `@Bean ObjectMapper`, and Boot steps back.
3. **Exclude it**: `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`.

```quiz A project has the JPA starter but no database address. The start fails with “Failed to configure a DataSource”. Why?
* The library is there, so Boot wants to set up a database, and the address is missing | Right. Give it an address, or remove the starter if you need no database.
- Boot always needs a database | Only if a database library is there.
- An `@Entity` class has a mistake | It doesn't come that far. Without a connection nothing is checked.
```

## A starter of your own

If ten teams in a company need the same thing, for example the same way to write logs, you make a starter. It has two parts: a class with `@AutoConfiguration` and conditions like above, and the file with its name. A team adds one dependency, and it works.

```task a1 | Write the bean method for a default `Clock` with the zone `UTC`. It should only be made if the app has no own `Clock`, and only if the setting `clock.enabled` is `true` or missing.
hint: @ConditionalOnMissingBean and @ConditionalOnProperty(name = "clock.enabled", matchIfMissing = true)
test: has @ConditionalOnMissingBean | The app should be able to bring its own clock.
test: has matchIfMissing = true | If the setting is missing, the clock should be made.
start:
class Clock { final String zone; Clock(String zone) { this.zone = zone; } }

@Configuration
class ClockAutoConfiguration {
  @Bean
  Clock clock() { return new Clock("UTC"); }
}
=== application.yaml
clock:
  enabled: false
sol:
class Clock { final String zone; Clock(String zone) { this.zone = zone; } }

@Configuration
class ClockAutoConfiguration {
  @Bean
  @ConditionalOnMissingBean
  @ConditionalOnProperty(name = "clock.enabled", matchIfMissing = true)
  Clock clock() { return new Clock("UTC"); }
}
=== application.yaml
clock:
  enabled: false
check:
void check(ApplicationContext c) { System.out.println(c.getBeansOfType(Clock.class).size()); }
```

?* How does auto-configuration work?
`@EnableAutoConfiguration` makes Boot read a list of configuration classes from every library (the `AutoConfiguration.imports` files). Each class has conditions, like "this class is on the classpath" or "no such bean exists yet". Only where all conditions are true, the beans are created. They are looked at after your own beans, so yours have priority.

?* How do you replace or switch off an auto-configuration?
Usually with a property. If that isn't enough, I define my own bean, and `@ConditionalOnMissingBean` makes Boot step back. As the last step I exclude the class with `exclude` on `@SpringBootApplication` or with `spring.autoconfigure.exclude`.

? How do you find out why a bean is there, or isn't?
Start with `--debug` and read the conditions report. With Actuator the endpoint `/actuator/conditions` shows the same in a running app, and `/actuator/beans` lists all beans.

? Which conditions do you know?
`@ConditionalOnClass`, `@ConditionalOnMissingClass`, `@ConditionalOnBean`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty`, `@ConditionalOnWebApplication`. `@Profile` is also one, for environments.

? How do you write your own starter?
A module with an `@AutoConfiguration` class whose beans have conditions, a `@ConfigurationProperties` class for settings, and the class name in the `AutoConfiguration.imports` file. Often a second, empty module lists the dependencies. That one is the starter.

?+ Why shouldn't you use `@ConditionalOnMissingBean` in a normal `@Configuration` class?
The answer depends on which classes were read before. For your own classes the order isn't promised. Auto-configuration classes are always read last, and among each other they can say `@AutoConfiguration(after = …)`.

?+ Doesn't all of this checking make the start slow?
A bit. Most conditions are cheap, and Boot filters many out early with an index prepared at build time. If the start really matters, there are ahead-of-time processing, class data sharing, and native images.

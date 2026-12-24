@chapter library | Files, dates and the web | Everyday jobs with the standard library
@topic Files
```java Write, read, search
import java.nio.file.*;
import java.util.stream.Stream;
---
Path file = Files.createTempFile("menu", ".txt");
Files.writeString(file, "tea 20\nbun 30\nmilk tea 40\n");
System.out.println(Files.readAllLines(file).size());
try (Stream<String> lines = Files.lines(file)) {          // reads bit by bit, good for big files
    System.out.println(lines.filter(l -> l.contains("tea")).toList());
}
Files.delete(file);
```
```out
3
[tea 20, milk tea 40]
```
`InputStream` and `OutputStream` carry **bytes**: pictures, zip files. `Reader` and `Writer` carry **characters**. A **buffered** one reads big pieces at once, instead of going to the disk for every byte.
@topic Dates and times
Use `java.time`. The old `Date` and `Calendar` can change under your feet, and `SimpleDateFormat` breaks when threads share it.
| Class | Holds | Use it for |
|---|---|---|
| `LocalDate` | a day | birthdays, due dates |
| `LocalDateTime` | day and time, no zone | a wall clock, wherever you are |
| `ZonedDateTime` | day, time and zone | a meeting in Pune |
| `Instant` | one moment for the whole world | logs, “created at” |
| `Duration` / `Period` | hours and seconds / years, months, days | how long |
```java One moment, two clocks
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
---
LocalDate due = LocalDate.of(2027, 1, 31).plusMonths(1);
System.out.println(due);                                       // no 31 February
System.out.println(ChronoUnit.DAYS.between(LocalDate.of(2027, 1, 1), due));

ZonedDateTime pune = ZonedDateTime.of(2027, 1, 5, 18, 30, 0, 0, ZoneId.of("Asia/Kolkata"));
DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
System.out.println(pune.format(f));
System.out.println(pune.withZoneSameInstant(ZoneId.of("Europe/London")).format(f));
System.out.println(pune.toInstant());
```
```out
2027-02-28
58
05/01/2027 18:30
05/01/2027 13:00
2027-01-05T13:00:00Z
```
> Store moments as `Instant` (UTC). Turn them into local time only when you show them.
@topic Calling a web API
```java HttpClient, Java 11, against a tiny server
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
---
HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
server.createContext("/tea", ex -> {
    byte[] body = "{\"price\":20}".getBytes();
    ex.sendResponseHeaders(200, body.length);
    ex.getResponseBody().write(body);
    ex.close();
});
server.start();

HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
HttpRequest request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/tea"))
        .timeout(Duration.ofSeconds(5))                        // always set a limit
        .GET().build();
HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.statusCode() + " " + response.body());
server.stop(0);
```
```out
200 {"price":20}
```
Create one `HttpClient` and use it for the whole app. It keeps connections open and shares them.
@topic Serialization
Java can turn objects into bytes with `Serializable`. A field marked `transient` is left out. `serialVersionUID` is a version number: if it does not match, reading fails.
Reading serialized bytes from strangers is dangerous, because it can run code you did not expect. For new systems use JSON or Protocol Buffers.
@can
- Read a big file without loading all of it
- Choose between `LocalDateTime` and `Instant` for “created at”
- Make a web request with a time limit
@qa
?* Why was java.time added when we already had Date?
`Date` and `Calendar` are mutable, confusing (months start at 0) and not thread-safe. `java.time` classes are immutable and have separate types for a day, a moment and a zone.
? LocalDateTime vs ZonedDateTime vs Instant?
`LocalDateTime` has no zone, so it is not one exact moment. `ZonedDateTime` has a zone. `Instant` is one exact point in time in UTC, and is best for storing.
? Byte streams vs character streams?
`InputStream` and `OutputStream` move raw bytes. `Reader` and `Writer` move text, using a charset such as UTF-8, the default since Java 18.
?* What is serialization? What does transient do?
Turning an object into bytes to store or send. The class implements `Serializable`. `transient` fields are skipped and come back as 0, false or null.
? What is serialVersionUID?
A version number for a serializable class. If the stored one and the class’s one differ, reading throws `InvalidClassException`. Set it yourself, or a small change to the class can break old data.
? Path and Files vs the old File class?
`Files` throws exceptions that say what went wrong, while `File` often only returns false. It also reads whole files in one line and can stream big ones.

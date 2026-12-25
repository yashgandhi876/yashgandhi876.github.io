## Files

```real Write, read, search
import java.nio.file.*;

void main() throws Exception {
    Path file = Files.createTempFile("menu", ".txt");
    Files.writeString(file, "tea 20\nbun 30\nmilk tea 40\n");
    System.out.println(Files.readAllLines(file).size());
    try (Stream<String> lines = Files.lines(file)) {          // reads bit by bit, good for big files
        System.out.println(lines.filter(l -> l.contains("tea")).toList());
    }
    Files.delete(file);
}
===
3
[tea 20, milk tea 40]
```

`InputStream` and `OutputStream` carry **bytes**: pictures, zip files. `Reader` and `Writer` carry **characters**. A **buffered** one reads big pieces at once, instead of going to the disk for every byte.

## Dates and times

Use `java.time`. The old `Date` and `Calendar` can change under your feet, and `SimpleDateFormat` breaks when threads share it.

| Class | Holds | Use it for |
|---|---|---|
| `LocalDate` | a day | birthdays, due dates |
| `LocalDateTime` | day and time, no zone | a wall clock, wherever you are |
| `ZonedDateTime` | day, time and zone | a meeting in Pune |
| `Instant` | one moment for the whole world | logs, “created at” |
| `Duration` / `Period` | hours and seconds / years, months, days | how long |

@demo zones

```real One moment, two clocks
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;

void main() throws Exception {
    LocalDate due = LocalDate.of(2027, 1, 31).plusMonths(1);
    System.out.println(due);                                       // no 31 February
    System.out.println(ChronoUnit.DAYS.between(LocalDate.of(2027, 1, 1), due));

    ZonedDateTime pune = ZonedDateTime.of(2027, 1, 5, 18, 30, 0, 0, ZoneId.of("Asia/Kolkata"));
    DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    System.out.println(pune.format(f));
    System.out.println(pune.withZoneSameInstant(ZoneId.of("Europe/London")).format(f));
    System.out.println(pune.toInstant());
}
===
2027-02-28
58
05/01/2027 18:30
05/01/2027 13:00
2027-01-05T13:00:00Z
```

> Store moments as `Instant` (UTC). Turn them into local time only when you show them.

## Calling a web API

```real HttpClient, Java 11, against a tiny server
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;

void main() throws Exception {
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
}
===
200 {"price":20}
```

Create one `HttpClient` and use it for the whole app. It keeps connections open and shares them.

## Serialization

Java can turn objects into bytes with `Serializable`. A field marked `transient` is left out. `serialVersionUID` is a version number: if it does not match, reading fails.

Reading serialized bytes from strangers is dangerous, because it can run code you did not expect. For new systems use JSON or Protocol Buffers.

## Practice

```problem clock | Seconds as a clock | easy
Turn seconds into `h:mm:ss`. Minutes and seconds always have two digits.
fn: String clock(int seconds)
test: 3661 => "1:01:01"
test: 59 => "0:00:59"
test: 36000 => "10:00:00"
test: 0 => "0:00:00"
hint: Hours are seconds / 3600. The minutes are the rest of that, divided by 60.
hint: String.format("%d:%02d:%02d", h, m, s)
after: %02d means: at least two digits, filled with 0.
java:
String clock(int seconds) {
  int h = seconds / 3600, m = seconds % 3600 / 60, s = seconds % 60;
  return String.format("%d:%02d:%02d", h, m, s);
}
```

```problem csv | Read a small table | medium
The first line has the names of the columns. Return the values of one column. If there is no such column, return an empty list.
fn: List<String> column(String text, String name)
test: "item,price\ntea,20\nbun,30", "price" => ["20", "30"]
test: "item,price\ntea,20", "item" => ["tea"]
test: "item,price\ntea,20", "size" => []
test: "a", "a" => []
hint: text.split("\n") gives the lines. text.lines() gives a stream of them.
hint: Arrays.asList(lines[0].split(",")).indexOf(name) finds the column, or -1.
after: Real CSV files may have commas inside quotes. Then use a library.
java:
List<String> column(String text, String name) {
  String[] lines = text.split("\n");
  int at = Arrays.asList(lines[0].split(",")).indexOf(name);
  List<String> result = new ArrayList<>();
  if (at < 0) return result;
  for (int i = 1; i < lines.length; i++) result.add(lines[i].split(",")[at]);
  return result;
}
```

```quiz A user in Pune and one in London look at the same order. How do you store when it was made?
* As an Instant | Right. It is one moment for the whole world. Each user sees it in their own time zone.
- As a LocalDateTime | It has no zone. 18:30 where?
- As text in the format of the user | You could not sort or compare it, and the other user would misread it.
```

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

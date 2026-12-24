// Practice for the Java Field Guide, https://yashgandhi.app/java-field-guide/
// Needs Java 21 or later. Run it with:  java Practice.java
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.function.*;
import java.util.stream.*;

public class Practice {
    record Person(String name, String city) {}
    sealed interface Shape permits Square, Box {}
    record Square(double side) implements Shape {}
    record Box(double w, double h) implements Shape {}

    // 1. Turn "tea" into "aet" without using reverse().
    static String reverse(String s) {
        return null;
    }

    // 2. Count each word. "a b a" gives {a=2, b=1}.
    static Map<String, Integer> countWords(String text) {
        return null;
    }

    // 3. The second largest different number. {5, 9, 9, 3} gives 5.
    static int secondLargest(int[] a) {
        return 0;
    }

    // 4. The first letter that appears once, or '-' if there is none.
    static char firstUnique(String s) {
        return '?';
    }

    // 5. Group names by city, with streams.
    static Map<String, List<String>> namesByCity(List<Person> people) {
        return null;
    }

    // 6. Names sorted by city, then by name.
    static List<String> sortPeople(List<Person> people) {
        return null;
    }

    // 7. Join two sorted arrays into one sorted array, in O(n), without sort().
    static int[] mergeSorted(int[] a, int[] b) {
        return null;
    }

    // 8. Use a switch with patterns and no default. A square's area is side * side.
    static double area(Shape s) {
        return 0;
    }

    // 9. Start `threads` threads. Each adds 1 to a shared counter `times` times. Return the exact total.
    static int countSafely(int threads, int times) throws Exception {
        return 0;
    }

    // 10. Ask both suppliers at the same time and return the sum. If one fails, count it as 0.
    static int bothPrices(Supplier<Integer> a, Supplier<Integer> b) {
        return -1;
    }

    // ---------- the checks: no need to change anything below ----------
    public static void main(String[] args) {
        check("1 reverse", () -> reverse("tea"), "aet");
        check("1 reverse empty", () -> reverse(""), "");
        check("2 countWords", () -> countWords("a b a"), Map.of("a", 2, "b", 1));
        check("3 secondLargest", () -> secondLargest(new int[]{5, 9, 9, 3}), 5);
        check("3 secondLargest negative", () -> secondLargest(new int[]{-1, -7, -3}), -3);
        check("4 firstUnique", () -> firstUnique("swiss"), 'w');
        check("4 firstUnique none", () -> firstUnique("aabb"), '-');
        check("5 namesByCity", () -> namesByCity(List.of(new Person("Rhea", "Pune"), new Person("Amit", "Surat"), new Person("Zoya", "Pune"))), Map.of("Pune", List.of("Rhea", "Zoya"), "Surat", List.of("Amit")));
        check("6 sortPeople", () -> sortPeople(List.of(new Person("Zoya", "Pune"), new Person("Bela", "Agra"), new Person("Amit", "Pune"))), List.of("Bela", "Amit", "Zoya"));
        check("7 mergeSorted", () -> Arrays.toString(mergeSorted(new int[]{1, 4, 9}, new int[]{2, 3})), "[1, 2, 3, 4, 9]");
        check("8 area square", () -> area(new Square(3)), 9.0);
        check("8 area box", () -> area(new Box(2, 5)), 10.0);
        check("9 countSafely", () -> countSafely(4, 50_000), 200_000);
        check("10 bothPrices", () -> bothPrices(() -> 20, () -> 30), 50);
        check("10 bothPrices one fails", () -> bothPrices(() -> 20, () -> { throw new IllegalStateException(); }), 20);
        System.out.println(passed + " of " + total + " passed");
    }

    static int passed, total;

    static void check(String name, Callable<Object> task, Object want) {
        total++;
        Object got;
        try {
            got = task.call();
        } catch (Exception e) {
            got = e;
        }
        boolean ok = Objects.equals(got, want);
        if (ok) passed++;
        System.out.println(ok ? "PASS  " + name : "TODO  " + name + ": expected " + want + ", got " + got);
    }
}

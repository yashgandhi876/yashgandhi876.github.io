= Eight light switches in a row. Each one is on or off. With eight switches you can show 256 different patterns. A computer stores every number like this. And sometimes it is easiest to work directly with the switches.

## Numbers as switches

@demo bitsw

Each place is worth twice the place to its right: 128, 64, 32, 16, 8, 4, 2, 1. The number 13 is 8 + 4 + 1, so `1101`.

| Sign | Meaning | Example (6 = 110, 3 = 011) |
|---|---|---|
| `&` | and: on where both are on | 6 & 3 = 2 (010) |
| `\|` | or: on where one is on | 6 \| 3 = 7 (111) |
| `^` | xor: on where they differ | 6 ^ 3 = 5 (101) |
| `<<` | move left: times 2 | 3 << 1 = 6 |
| `>>` | move right: half, rounded down | 6 >> 1 = 3 |

## Four tricks

```code Four small tricks
java:
void main() {
  int n = 12;                                  // 1100
  System.out.println((n & 1) == 0);            // even?
  System.out.println(n & (n - 1));             // take away the lowest 1: 1000
  System.out.println((n & (1 << 2)) != 0);     // is switch 2 on?
  System.out.println(5 ^ 9 ^ 5);               // equal ones cancel out
}
js:
const n = 12;                                  // 1100
console.log((n & 1) === 0);                    // even?
console.log(n & (n - 1));                      // take away the lowest 1: 1000
console.log((n & (1 << 2)) !== 0);             // is switch 2 on?
console.log(5 ^ 9 ^ 5);                        // equal ones cancel out
```

> The most useful one is **xor**: `x ^ x = 0` and `x ^ 0 = x`. The order doesn’t matter. Everything that comes in pairs disappears.

A number as a **set**: switch i is on if thing i is in it. So all subsets of n things are simply the numbers from 0 to 2ⁿ - 1.

## When numbers get too big

```code Too big for an int
java:
void main() {
  int big = Integer.MAX_VALUE;
  System.out.println(big + 1);                 // wraps round to the smallest
  System.out.println(big + 1L);                // long has room
}
js:
const big = 2147483647;
console.log((big + 1) | 0);                    // bit signs work with 32 bits and wrap round
console.log(big + 1);                          // a normal number has room, up to 2 ** 53
```

! In JavaScript all numbers are doubles: whole numbers are exact up to 2⁵³. For more there is `BigInt`. But bit signs always cut to 32 bits.

## Numbers that come up often

- **Greatest common divisor** (Euclid): `gcd(a, b) = gcd(b, a % b)` until b is 0. O(log n).
- **Is it prime?** Try divisors up to the root of n. If no divisor is there, there is none above it either.
- **All primes up to n:** the sieve. Cross out all multiples of 2, 3, 5, … What is left is prime.
- **Fast power:** x¹⁰ = (x⁵)². Halve the exponent each time: O(log n).

@demo sieve

```problem single | The lonely number | easy
Every number appears twice, only one appears once. Find it with O(1) extra space.
fn: int lonely(int[] nums)
test: [2, 2, 1] => 1
test: [4, 1, 2, 1, 2] => 4
test: [7] => 7
test: [-3, 5, 5] => -3
hint: Which operation makes equal numbers disappear?
hint: xor all numbers together.
after: O(n) time, O(1) space.
java:
int lonely(int[] nums) {
  int x = 0;
  for (int n : nums) x ^= n;
  return x;
}
js:
function lonely(nums) {
  return nums.reduce((x, n) => x ^ n, 0);
}
```

```problem ones | Count the ones | easy
How many ones does the number have in binary? n is 0 or more.
fn: int ones(int n)
test: 11 => 3
test: 128 => 1
test: 0 => 0
test: 2147483647 => 31
hint: n & 1 is the last switch. n >> 1 moves on.
hint: Faster: n & (n - 1) takes away one 1 each time. How often until it is 0?
after: O(number of ones).
java:
int ones(int n) {
  int count = 0;
  while (n != 0) { n &= n - 1; count++; }
  return count;
}
js:
function ones(n) {
  let count = 0;
  while (n) { n &= n - 1; count++; }
  return count;
}
```

```problem primes | How many primes? | medium
How many prime numbers are smaller than n?
fn: int primes(int n)
test: 10 => 4
test: 0 => 0
test: 2 => 0
test: 3 => 1
test: 500 => 95
hint: Checking each number on its own is slow. Cross out multiples instead.
hint: For p you can start crossing out at p · p. Smaller multiples are already gone.
after: The sieve of Eratosthenes: O(n log log n), nearly O(n).
java:
int primes(int n) {
  boolean[] out = new boolean[Math.max(n, 2)];
  int count = 0;
  for (int p = 2; p < n; p++) {
    if (out[p]) continue;
    count++;
    for (long k = (long) p * p; k < n; k += p) out[(int) k] = true;
  }
  return count;
}
js:
function primes(n) {
  const out = [];
  let count = 0;
  for (let p = 2; p < n; p++) {
    if (out[p]) continue;
    count++;
    for (let k = p * p; k < n; k += p) out[k] = true;
  }
  return count;
}
```

```problem pow | Fast power | medium
Calculate x to the power of n without a built-in function. n can be negative. Aim for O(log n).
fn: double power(double x, int n)
test: 2, 10 => 1024
test: 2, -2 => 0.25
test: 3, 0 => 1
test: 1.5, 3 => 3.375
test: 1, 2147483647 => 1
hint: x to the power of 10 is (x to the power of 5) squared.
hint: If n is odd, multiply once more by x.
hint: Negative n: calculate with 1 / x. In Java use long, because -n of the smallest int doesn’t fit.
after: O(log n) multiplications: about 31 for the biggest int.
java:
double power(double x, int n) {
  long k = n;
  if (k < 0) { x = 1 / x; k = -k; }
  double out = 1;
  while (k > 0) {
    if (k % 2 == 1) out *= x;
    x *= x;
    k /= 2;
  }
  return out;
}
js:
function power(x, n) {
  if (n < 0) { x = 1 / x; n = -n; }
  let out = 1;
  while (n > 0) {
    if (n % 2 === 1) out *= x;
    x *= x;
    n = Math.floor(n / 2);
  }
  return out;
}
```

```quiz What does n & (n - 1) == 0 tell you, if n is bigger than 0?
- n is even | 6 is even, but 6 & 5 is 4.
* n is a power of two | Right. It has a single 1, and that one was just taken away.
- n is 0 | We said n is bigger than 0.
```

?* How do you check whether a number is a power of two?
n > 0 and n & (n - 1) equals 0. Powers of two have a single 1 in binary.
?* How do you find the one number that has no partner?
xor all of them. Equal numbers cancel out, the rest is the answer. O(n) time and O(1) space.
? What is the difference between >> and >>>?
Both move right. >> keeps the sign: -8 >> 1 is -4. >>> fills with zeros, so a negative number becomes a big positive one.
? What happens on overflow in Java?
An int wraps round silently: the biggest plus one is the smallest. There is no error. Math.addExact throws an exception, and long gives more room.
?+ How do you check for a prime number?
I test divisors up to the square root. If n = a · b, one of them is not above the root. That is O(√n). For many numbers I build a sieve.
?+ How do you swap two numbers without a third variable?
With xor: a ^= b, b ^= a, a ^= b. It is a nice puzzle. In real code I use a third variable, because it is easier to read.

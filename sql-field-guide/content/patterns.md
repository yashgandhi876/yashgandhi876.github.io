= Interviewers don't invent new puzzles every day. Most query questions are one of about ten patterns in a new costume. Learn to recognise the pattern, and the query almost writes itself.
## Before you write anything
1. **Repeat the question** in your own words, with a small example.
2. **Ask about the edges.** Can there be ties? `NULL`s? People with no orders? Should they appear with 0?
3. **Say what one row of the result is.** “One row for each customer and month.”
4. **Build it in steps**, with `WITH`, and say aloud what each step gives.
5. **Test it in your head** with three rows, one of them nasty.
~ “Before I start: if two people share the highest salary, do you want the next different salary, or the second person?” Asking this shows more skill than typing fast.
## The patterns
| The question says | Think of |
|---|---|
| “second highest”, “Nth highest” | `DENSE_RANK`, or `MAX` below `MAX` |
| “top 3 per department” | `ROW_NUMBER` or `DENSE_RANK` with `PARTITION BY` |
| “the latest … of each” | `ROW_NUMBER` with the date going down |
| “who never …”, “without any” | `LEFT JOIN … IS NULL`, or `NOT EXISTS` |
| “more than their manager” | self join |
| “appears more than once” | `GROUP BY … HAVING COUNT(*) > 1` |
| “both A and B”, “all of” | `GROUP BY … HAVING COUNT(DISTINCT …) = n` |
| “compared with the previous month” | `LAG` |
| “running total”, “so far” | `SUM … OVER (ORDER BY …)` |
| “days in a row”, “streak” | gaps and islands |
| “one column for each month” | `SUM(CASE …)` |
Now solve them. Each answer is checked on two sets of rows, one of them hidden, with ties and missing values.
## Nth highest and top N
```task p2nd | Show the `name` of everyone who earns the second highest **different** salary.
hint: DENSE_RANK() OVER (ORDER BY salary DESC) in a CTE, then place 2.
sol:
WITH r AS (SELECT name, DENSE_RANK() OVER (ORDER BY salary DESC) AS place FROM employees) SELECT name FROM r WHERE place = 2;
```
```task ptop2 | Show the two most expensive products of each category: `category`, `name` and `price`. If prices are equal, the lower `id` goes first, and never show more than two.
hint: ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC, id), then rn <= 2.
sol:
WITH r AS (SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC, id) AS rn FROM products) SELECT category, name, price FROM r WHERE rn <= 2;
```
## First and latest
```task pfirst | For every customer who has ordered, show `customer_id` and the `total` of their **first** order.
hint: ROW_NUMBER for each customer, sorted by placed_on and id.
sol:
WITH r AS (SELECT customer_id, total, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed_on, id) AS rn FROM orders) SELECT customer_id, total FROM r WHERE rn = 1;
```
## All of them
“Which customers bought from **every** category?” Count the different categories each one bought, and compare with how many there are.
```task pall | Show the `customer_id` of customers who have ordered both a `tea` and a `coffee` product, in any of their orders, whatever the status.
hint: Join orders, order_items and products. Keep only the two categories, group by customer, and ask for 2 different ones.
sol:
SELECT o.customer_id FROM orders o JOIN order_items i ON i.order_id = o.id JOIN products p ON p.id = i.product_id WHERE p.category IN ('tea', 'coffee') GROUP BY o.customer_id HAVING COUNT(DISTINCT p.category) = 2;
```
## Month by month
```task pmom | For each month of 2026 that has **paid** orders, show the month number, the money, and the change from the month before it in the list. The first month has `NULL`.
hint: First a CTE with the money for each month. Then money - LAG(money) OVER (ORDER BY m).
order: 0
sol:
WITH x AS (SELECT MONTH(placed_on) AS m, SUM(total) AS money FROM orders WHERE status = 'paid' AND placed_on >= '2026-01-01' AND placed_on < '2027-01-01' GROUP BY MONTH(placed_on)) SELECT m, money, money - LAG(money) OVER (ORDER BY m) AS diff FROM x ORDER BY m;
```
```task pshare | For each customer with paid orders, show `customer_id` and their share of all paid money, in percent, rounded to 1 decimal.
hint: Divide each customer's sum by the sum of everything. A window without PARTITION BY gives the total: SUM(SUM(total)) OVER ().
sol:
SELECT customer_id, ROUND(100.0 * SUM(total) / (SELECT SUM(total) FROM orders WHERE status = 'paid'), 1) AS share FROM orders WHERE status = 'paid' GROUP BY customer_id;
```
## Days in a row: gaps and islands
This one looks impossible until you know the trick. Number the login days of one customer: 1, 2, 3, 4. Now subtract that number from the date.
@fig islands
As long as the days follow each other, both grow by one, so the difference stays the **same**. After a gap it changes. The difference is a name for each island, and you can group by it.
```sql Each streak of customer 1
WITH n AS (
  SELECT customer_id, day,
         DATEDIFF(day, '2026-01-01')
           - ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY day) AS island
  FROM logins
)
SELECT MIN(day) AS from_day, MAX(day) AS to_day, COUNT(*) AS days
FROM n
WHERE customer_id = 1
GROUP BY island
ORDER BY from_day;
```
```task pstreak | Show the `customer_id` of everyone who logged in on at least **3 days in a row**. Show each customer once.
hint: Use the CTE from above, group by customer_id and island, and keep COUNT(*) >= 3. Then DISTINCT.
sol:
WITH n AS (SELECT customer_id, day, DATEDIFF(day, '2026-01-01') - ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY day) AS island FROM logins) SELECT DISTINCT customer_id FROM n GROUP BY customer_id, island HAVING COUNT(*) >= 3;
```
## A few more to be sure
```task pabove | Who earns more than the average of their department? Show the `name`. Leave out people without a department.
hint: AVG(salary) OVER (PARTITION BY dept_id) in a CTE, or a correlated subquery.
sol:
SELECT name FROM (SELECT name, dept_id, salary, AVG(salary) OVER (PARTITION BY dept_id) AS a FROM employees WHERE dept_id IS NOT NULL) t WHERE salary > a;
```
```task preports | Show the `name` of every manager who has at least 2 people reporting **directly** to them, and how many.
hint: Join employees to itself, group by the manager, HAVING COUNT(*) >= 2.
sol:
SELECT m.name, COUNT(*) AS people FROM employees e JOIN employees m ON m.id = e.manager_id GROUP BY m.id, m.name HAVING COUNT(*) >= 2;
```
```task ptogether | Which pairs of products were bought in the same order? Show the two product ids, the smaller one first, and in how many orders the pair appears.
hint: Join order_items to itself on order_id, with a.product_id < b.product_id.
after: This is the idea behind “people also bought”.
sol:
SELECT a.product_id, b.product_id, COUNT(*) FROM order_items a JOIN order_items b ON a.order_id = b.order_id AND a.product_id < b.product_id GROUP BY a.product_id, b.product_id;
```
## Design questions
Sometimes there is no query. You get a sentence such as “design the tables for a cinema booking site”. Go in this order:
1. **Nouns become tables**: film, hall, seat, show, booking, customer.
2. **Verbs become relationships**: a show plays one film in one hall. A booking holds many seats.
3. **Rules become constraints**: a seat can be sold once for each show, so `UNIQUE (show_id, seat_id)`. The database itself now prevents double booking, even when two people press the button together.
4. **Questions become indexes**: “all shows of this film today” needs an index on `(film_id, starts_at)`.
?* Find the Nth highest salary.
Give each salary a place with `DENSE_RANK() OVER (ORDER BY salary DESC)` in a CTE and keep place N. With `LIMIT 1 OFFSET N-1` you need `DISTINCT`, or ties give the wrong place.
?* Find the top three earners in each department.
`DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)` in a CTE, then `place <= 3`. Use `ROW_NUMBER` if they want exactly three people even when salaries are equal.
?* Find employees who earn more than their manager.
Join the table to itself: `FROM employees e JOIN employees m ON e.manager_id = m.id WHERE e.salary > m.salary`.
?* Find users who logged in three days in a row.
Subtract a `ROW_NUMBER` from the date. Days that follow each other give the same result, so group by it and keep groups of at least three. If someone can log in twice a day, remove the repeats first.
? Find customers who bought every product.
Group by customer and compare `COUNT(DISTINCT product_id)` with the number of products: `HAVING COUNT(DISTINCT product_id) = (SELECT COUNT(*) FROM products)`.
? Calculate the change from month to month.
First sum for each month in a CTE. Then use `LAG(money) OVER (ORDER BY month)` and subtract. Say what should happen when a month has no rows at all: it is missing, not zero, unless you join with a calendar.
? Swap the values “m” and “f” in a column with one statement.
`UPDATE people SET sex = CASE sex WHEN 'm' THEN 'f' ELSE 'm' END`. If the column can hold other values, add `WHERE sex IN ('m', 'f')`.
? How would you find the median salary?
Number the rows and count them with window functions, then average the one or two rows in the middle. PostgreSQL and Oracle have `PERCENTILE_CONT(0.5)` for it.
?+ Your query is right. How would it behave with 100 million rows?
Say what it has to read, which index would help, whether it sorts a lot, and whether you could work with one month at a time. Then say you would check with `EXPLAIN`.
?+ How do you test a query?
With a few rows that contain the hard cases: ties, `NULL`s, a customer without orders, an empty table, repeated rows. Compare with a result you worked out by hand.

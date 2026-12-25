= Anyone can list the tools in a project. The person who built it can say why each one is there, what went wrong and what they would change. Interviewers keep asking “why” until they reach the end of what you know.
## Tell it in five steps
Pick two projects and prepare each one in this order. It should take about two minutes.
1. **Problem.** Who had it, and what did it cost them?
2. **Your part.** Team size, and what was yours.
3. **How it works.** The path of one request, from start to end.
4. **One hard choice.** The options, what you picked and why.
5. **Result.** What changed, and what you would do differently.
## See it on one example
“Staff at the bookshop could not find an order quickly while a customer was on the phone. We were four people, and the search was mine. A request comes to the order service, which looks in a search index (a copy of the data arranged for quick searching) and gets back order numbers, then loads the details from the database. I could have only added database indexes, but staff search by part of a name, and that was still slow. The cost is that the index can be a few seconds behind. Search went from 15 seconds to 2. Next time I would measure first, because I spent a week on a part that was not slow.”
Look at what this does. It says “mine”, it names a cost, and it admits a mistake. All three make it believable.
## The ladder of questions
Interviewers go down one step at a time. The top steps can be memorised. The lower ones cannot.

@demo ladder
> For every tool in your project, prepare one sentence that starts “We could have used something simpler, but...”. If you cannot finish it, the honest answer is “I would choose the simpler one today”, and that is a good answer too.
## A student project works too
“Students in my hostel kept losing track of who paid for what. I made a small web page on my own. You add an expense, the page saves it, and it shows who owes whom. I could have used a spreadsheet, but people did not open it on their phones. Twelve of us used it for a year. Next time I would ask two friends to try it in the first week, because my first version had a button that nobody found.”
Problem, my part, how it works, one choice, result. It is the same five steps, with no big system needed.
## Draw it
In many rounds you will be asked to draw. Practise until you can do it in one minute: the user on the left, your services in the middle, stored data on the right, and arrows with a word on each. Put a star on the part you built.
@fig project
## When the project is secret
You can share the shape without the secret. “I cannot name the client, but it was a system with about ten thousand orders a day.” Never show private code or screens. It makes the interviewer wonder what you will show others about them.

## What do you say?

```quiz “Why did you use Redis here?” (Redis keeps copies of data in memory, so that reading is fast.) The truth is that it was there before you joined.
- “Because Redis is very fast.” | True for many tools. The next question is “fast compared to what?”
* “It was there when I joined. It keeps product pages from hitting the database each time. If I started today, I would first check whether we need it.” | It is honest, shows you understand its job, and shows your own judgement.
- “Our architect decided.” | It may be true, but it says you did not wonder why.
```

```quiz “What was your part?” You were one of six people.
- “We built the full platform.” | They will ask again, and the second time it sounds as if you are hiding something.
* “The payment retries were mine. I also reviewed the order code.” | A clear line around your part makes the rest believable.
- “I did almost everything.” | Then you must be ready to answer about everything.
```

?* Tell me about the most challenging project you worked on.
**What they want to know:** What do you find hard, and what do you do then?
**How to answer:** Choose one with a real difficulty and tell it in the five steps. Spend half of the time on the hard choice.
**Avoid:** Choosing the biggest project when your part in it was small.
?* What was your role in the project?
**What they want to know:** Did you build it, or were you near it?
**How to answer:** Team size first, then your part, then one thing you decided yourself.
**Avoid:** Saying only “we”.
?* What would you do differently now?
**What they want to know:** Can you judge your own work?
**How to answer:** One real change with the reason. “I would write tests for the price rules first. We found two mistakes only after release.”
**Avoid:** “Nothing” or a long list that makes the project sound bad.
?+ How did you know that it worked?
**What they want to know:** Do you measure, or hope?
**How to answer:** What you looked at before and after. Even “support calls about this stopped” is a measure.
**Avoid:** A number you cannot explain.
?+ What broke after you released it?
**What they want to know:** Have you looked after real software?
**How to answer:** What you saw, how you found the cause, and what stops it from happening again.
**Avoid:** “Nothing broke.”
?+ How would it cope with ten times more users?
**What they want to know:** Do you know your weakest part?
**How to answer:** Name the part that breaks first and why, then the smallest fix. “The database would go first, because every page reads from it.”
**Avoid:** Naming big tools before you name the problem.

## You are ready when you can
```can
Tell two projects in two minutes each, in five steps
Draw one of them in a minute with the part I built marked
Give one reason and one cost for every tool in them
```

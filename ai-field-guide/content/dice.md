= The model gives you chances, not an answer. Then something has to **choose**, like rolling a loaded dice. How bold the roll is, you can set.
## Temperature
At **temperature** 0 the most likely word always wins. Higher values give the others a better chance.
@demo dice
```lab The same model, calm and wild
learn the cat sat on the mat. the cat ate the fish. the dog sat on the sofa. the cat saw the dog.
write the --temperature=0
write the --temperature=0
write the --temperature=1.5 --seed=2
write the --temperature=1.5 --seed=5
```
| Setting | Good for |
|---|---|
| low (0 to 0.3) | taking facts out of a text, sorting, code |
| middle (about 0.7 to 1) | conversation, normal texts |
| high (over 1) | collecting wild ideas |
Many of the newest models no longer let you change it, because they choose well by themselves. Even at 0 the answers of large models can differ a little from run to run.
## Why it makes things up
Now teach the model three capitals and ask for a fourth, that it has never read about:
```lab Sure, and wrong
learn the capital of france is paris. the capital of italy is rome. the capital of japan is tokyo.
write the capital of italy is
write the capital of spain is
next the capital of spain is
```
“The capital of Spain is Paris.” It never learned a wrong fact. After “is” there has always been a city, so it puts a city. This is a **hallucination**: text that sounds right and isn’t.
> The model is built to write what is **likely**, not what is **true**. Mostly that is the same. Where it knows little, it isn’t, and the sentence sounds just as sure.
Large models have learned to say “I don’t know” far more often. But it still happens, mostly with names, numbers, quotes, laws, links and rare topics.
## What helps
- **Give it the source**, and let it answer only from there (chapter 6).
- **Allow it not to know:** “If you aren’t sure, say so.”
- **Ask for the exact quote** or the link, and open it.
- **Let it use a tool:** a calculator for sums, a search for news.
- **Let something check it:** a test, a second source, a person.
```task d1 | The model says that Spain’s capital is Paris. Repair it with one more sentence, in the same form as the others, and let it continue “the capital of spain is”.
given: learn the capital of france is paris. the capital of italy is rome.
state: both
hint: `learn the capital of spain is madrid.`
sol:
learn the capital of spain is madrid.
write the capital of spain is
```
```task d2 | Show the chances after “the”, once as counted and once at temperature 0.3. Watch what happens to the favourite.
given: learn the cat sat on the mat. the cat ate the fish. the dog sat on the sofa.
state: both
hint: `next the`, and then the same with `--temperature=0.3`
sol:
next the
next the --temperature=0.3
```
```quiz A chatbot names a book that doesn’t exist, with author and year. What happened?
* It put together what usually stands there | A title, a name and a year look right in that place.
- It lied | It has no plan to deceive you. It continues text.
- Somebody taught it this wrong book | Not necessary. It never needed to see it.
```
~ “The model outputs probabilities, and sampling picks one. Temperature makes the choice calmer or bolder. Hallucinations happen because it produces likely text, not checked facts. I give it sources, let it say ‘I don’t know’, and check.”
?* What is a hallucination, and how do you reduce it?
A statement that sounds sure and is wrong or made up. Give the model the sources (RAG), let it quote them, allow “I don’t know”, use tools for facts and sums, and check the result.
?* What does temperature do?
It changes how bold the choice of the next token is. Low: nearly always the most likely one. High: unlikely ones get a chance, too. It makes answers more varied, not more clever.
? What are top-p and top-k?
Two ways to cut off the unlikely rest. Top-k keeps the k best tokens. Top-p keeps as many as are needed to reach, say, 90% together.
? You need the same answer each time. Is temperature 0 enough?
It helps, but large models can still differ a little, because of how the computers calculate in parallel. If it must be the same, save the answer.
? Can you train hallucinations away completely?
Not so far. They have become much rarer. As long as a model produces the likely text, it can be wrong. So plan the checking into your product.
?+ How would you find out how often your chatbot makes things up?
Take real questions with known answers, and also some that your documents don’t answer. Count wrong claims, and count how often it rightly says “I don’t know”. Repeat it after each change.

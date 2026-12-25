= You change a recipe, taste one spoonful and say: better. But is it better for all guests? A cook who wants to be sure lets ten people taste both. In AI work this is called an **eval**.
## Why trying it once isn’t enough
Normal programs give the same answer to the same question. A model can answer differently each time, and there are many right ways to say something. So “I tried it, it looks good” tells you little.
@demo evals
Version B is better at what you were looking at. It got worse at something nobody looked at. Only the list shows it.
## Build a small one
1. Collect **20 to 50 real cases**. Also strange ones, and those that went wrong before.
2. Write down for each what a good answer must contain, or must not.
3. Let each version answer all of them.
4. Count. Then read the wrong ones, because they tell you what to change.
5. Every mistake from real life becomes a new case.
| Way to judge | Good for | Weak at |
|---|---|---|
| Code: right word, right number, valid JSON | facts, formats | free text |
| A second model as judge | tone, completeness | it likes long answers, and answers like its own |
| People | everything, the measure for the other two | slow and expensive |
> First choose how you will measure, then change the prompt. Otherwise you only change it until you like it.
## Numbers for products
- **Quality:** share of cases that pass
- **Time:** until the first word, and until the end. Look at the slow ones, not only the average
- **Cost** per solved case, not per call
- **Safety:** what happens with rude, sick or tricky questions
```quiz Your new prompt passes 46 of 50 cases, the old one passed 44. What do you say?
* Probably no real difference. Read the cases that changed | Two cases can be luck. Repeat it, or add more cases.
- It is 5% better, ship it | With 50 cases, that isn’t sure at all.
- Tests are useless for AI | They are the only thing that shows you the side effects.
```
```quiz A model judges which of two answers is better. What do you do about its habits?
* Swap the order of the two, and compare some with the judgement of people | Judges tend to prefer the first or the longer one.
- Nothing, it is objective | It isn’t. It has a taste.
- Ask it to be fair | It says yes, and goes on as before.
```
~ “I keep a list of real cases with what a good answer needs, and run every prompt or model change against it. Code checks what can be checked, a model judges the rest, and people check the judge.”
?* How do you test an AI feature?
With a fixed list of real cases and clear criteria. Run it with each change, count, and read the failures. Every mistake in production becomes a new case.
?* How do you know that a new prompt is better?
Run both on the same cases, several times. Look at the share that passes and at the cases that got worse. One good example proves nothing.
? What is an LLM as a judge?
A model that marks the answers of another, by written criteria. It is fast and cheap. It has habits, such as liking long answers, so compare it with people on a sample.
? What do benchmarks tell you?
Roughly how strong a model is in general. They don’t tell you how it does your job, and models may have seen the questions in training. Your own cases count more.
? What would you watch in production?
Time, cost, errors, how often people press “bad answer” or ask again, and a daily sample that somebody reads. Remove personal data from the logs.
?+ The provider replaces the model with a new version. What do you do?
Pin the version if you can. Run your cases on the new one before you switch, first for a small part of the users, and keep the way back open.

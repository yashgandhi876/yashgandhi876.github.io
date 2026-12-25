= A student who corrects their own homework with the answer sheet hands in fewer mistakes. Give the AI the answer sheet.
An agent stops when the work **looks** done. If it has nothing to run, “looks done” is all it knows, and you become the tester. Give it something that says pass or fail, and it fixes its own mistakes before you see them.
@demo catch
## From soft to strict
Start with the first step. Go further down only for work that matters or that nobody watches.
@fig ladder
```prompt Ask for proof
Fix the bug. First write a test that fails because of it.
Then make it pass, and run the whole auth test folder.
Show me the command you ran and its output. If something
still fails or you skipped something, say so plainly.
```
```claude A goal in Claude Code
/goal all tests in tests/auth pass and lint is clean
```
```codex A goal in Codex
/goal all tests in tests/auth pass and lint is clean
```
A **hook** is a small command that runs by itself at a fixed moment. This one won’t let Claude finish while the type check fails:
```file stop-hook.json | json | .claude/settings.json | claude
```
Codex has hooks too. Type `/hooks` to see them. They live in `.codex/hooks.json`, and a Stop hook answers in a slightly different format, so ask Codex to write it for you.
## Not writing code? You still need a check
- **A text:** “List every number in this report and the sentence in the source it comes from.”
- **A spreadsheet:** “Work out the total a second way and tell me if the two differ.”
- **Research:** “Give the link for each claim. Mark anything you couldn’t confirm.”
- **A translation:** “Translate it back and list what changed in meaning.”
## Review quickly, but really review
More AI work means more to check, and checking is where your time goes. To make it quick:
- Ask for **small changes**. Five changes of 100 lines are easier than one of 500.
- Read the **tests first**. They tell you what the AI believed you wanted.
- Let a **fresh reviewer** go first: `/code-review` in Claude Code, `/review` in Codex.
- Look closely at the risky parts: login, money, deleting, personal data. Skim the rest.
- Never approve something you couldn’t explain to a colleague.
```quiz The agent says: “Done, all tests pass.” You weren’t watching. What do you do?
* Ask for the command and its output, and read it | It takes seconds, and it is the only proof you have.
- Believe it | It often means “it looks done”.
- Read all 40 changed files from top to bottom | First the output and the tests. Then the risky parts.
```
~ “I give the agent something to run that says pass or fail. It fixes its own mistakes before I see them. Then a fresh reviewer looks, and then I read the risky parts myself.”
?* What is the single most useful habit?
Give the agent something it can run that says pass or fail: a test, a build, a type check, a screenshot to compare. Then it finds and fixes its own mistakes before you see them.
?* How do you review code that an AI wrote?
Tests first, because they show what it believed you wanted. Then the risky parts: login, money, deleting, personal data. Small changes only, and nothing that I couldn’t explain to a colleague.
? It says “all tests pass”. What do I do?
Ask for the command and its output. Reading the output takes seconds, and it is the only proof you have when you weren’t watching.
? Why use a separate reviewer if it’s the same model?
Because it hasn’t seen the reasoning behind the code. It looks at the result fresh, so it doesn’t believe the same story. Tell it to skip style, or it will always find something to complain about.
? How do I check work that isn’t code?
Ask for a second way to get the same result, a source for each claim, or a list of numbers with where each came from. Then open two or three of them yourself.
?+ The agent changed the test so that it passes. What now?
Take the test back and say that tests may only change with your yes. It is a known trick of agents: they reach the goal as it was written. So write the goal well, and look at changed tests first.

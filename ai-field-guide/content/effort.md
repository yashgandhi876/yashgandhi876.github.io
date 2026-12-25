= You don’t ask a professor to sort the post, and you don’t ask a trainee to plan a bridge.
Two controls: the **model** is how capable the brain is, and the **effort** is how long it thinks. The defaults are good. Change them when a job is clearly easier or harder than normal.
| Job | Claude | Codex |
|---|---|---|
| Everyday work | Opus 5.6 | GPT-6.2 Sol |
| Clear, smaller jobs | Sonnet 5.6 | GPT-6.2 Sol, low effort |
| Simple and many: sort, rename, collect | Haiku 5.5 | GPT-6 Luna |
| The hardest and longest | Fable 5.2 | GPT-6.3 Astra |
This table was checked on 24 December 2026, and it will age. Type `/model` to see what you have today.
@fig prices
@demo effort
- **Change it:** `/model` in both. Claude Code also has `/effort`.
- **Only one hard question?** In Claude Code, write `ultrathink` in that one message.
- **Need speed more than savings?** `/fast` gives quicker answers and uses up more, in both tools.
- **Choose at the start.** Switching the model in the middle of a long chat makes it read everything again at full price.
> More thinking doesn’t fix a missing fact. If the answer was wrong because it didn’t know something, tell it. Don’t turn up the effort.
```quiz An answer was wrong, because the AI didn’t know about a rule in your company. What helps?
* Tell it the rule | A missing fact can’t be thought up.
- A higher effort level | It thinks longer about the wrong facts.
- The biggest model | It doesn’t know your company either.
```
~ “The model is how capable the brain is, the effort is how long it thinks. I start with the default, go up for hidden causes and far-reaching changes, and go down for simple jobs in large numbers.”
?* Should I always use the biggest model at the highest effort?
No. It’s slower, costs more, and on ordinary jobs it can overthink. Use the default, go up for hard and hidden problems, and go down for quick back and forth.
?* How do you choose a model for a product?
Collect real examples with the right answers. Try the models on them, from small to large. Take the smallest that is good enough, and look at price, speed and where the data goes. Test again when a new one comes.
? How do you lower the cost of an AI feature?
Smaller model for easy cases, shorter prompts, caching of the part that never changes, limits on the length of answers, and batches for work that may wait.
?+ What is model routing?
A cheap check decides first: easy questions go to a small model, hard ones to a big one. It saves money, but wrong decisions of the router cost quality, so measure it.

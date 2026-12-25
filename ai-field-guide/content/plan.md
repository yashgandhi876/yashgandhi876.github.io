= Nobody builds a house and draws the plan afterwards. Changing a line on paper costs a minute.
If a wrong start would cost you more than ten minutes, plan first. In **plan mode** the agent reads and thinks but changes nothing until you say yes.
| The job | Plan first |
|---|---|
| Fix a typo, rename something, a clear small bug | No. Just ask |
| Touches many files, or you can’t name the files | Yes |
| Two good ways to do it, and you care which | Yes |
| Changes a database, payments or login | Always |
**You don’t know exactly what you want yet?** Let the AI ask you. This is the most useful prompt in the guide:
```prompt Let it interview me
I want to add [feature], but I haven't thought it through.
Interview me, one question at a time, about users, edge cases,
what is out of scope and how we will know it works.
Stop when you could write the spec. Then write it to SPEC.md.
```
Then open a **new session** and say “Build what is in SPEC.md”. The new session starts clean, with a clear definition of done.
```claude Plan mode in Claude Code
/plan add rate limiting to the public API
```
```codex Plan mode in Codex
/plan add rate limiting to the public API
```
**How to read a plan in one minute.** Look for four things: does it touch the right files, does it do something you didn’t ask for, does it say how it will check itself, and what would be hard to undo?
> It is cheap to change a plan and expensive to change code. Argue with the plan.
```quiz For which of these do you plan first?
* Change how prices are stored in the database | Many places read them, and a mistake is hard to undo.
- Correct a typo on the start page | Just ask.
- Rename one variable | Small, clear and easy to check.
```
~ “I plan when a wrong start would cost more than ten minutes. I let the AI interview me, write the result as a spec, and build from that in a fresh session.”
?* When should I use plan mode?
When a wrong start costs more than about ten minutes: many files, more than one good way, or something that is hard to undo such as a database change. Skip it for small, clear jobs.
? I don’t know exactly what I want. What do I ask?
Ask the AI to interview you, one question at a time, and to write the result down as a spec. Then start a new session that builds from that file.
?+ What is spec-driven development?
You write down what the program should do and how it is checked, and let agents build from that. The spec is kept and changed first. It is an old idea that pays off more now, because building got cheap.

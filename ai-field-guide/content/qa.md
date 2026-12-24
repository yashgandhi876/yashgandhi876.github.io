@group The big picture
?* Why doesn’t a very fast AI make me 10 times faster?
Because the parts it doesn’t do still take your time. If half the job stays with you, 2 times faster is the limit, however fast the AI is. To go further you hand over more, explain and check in less time, and have less redone.
?* What is the difference between a chat and an agent?
A chat gives you an answer. An agent works in a loop: it reads, acts, looks at the result and tries again until the goal is reached. Claude Code and Codex are agents.
? What do the studies say about speed?
It’s mixed. In 2025, METR found experienced developers took 19% longer with AI, while they believed they were 20% faster. Its 2026 data points towards faster, but the ranges include zero. A Microsoft study found about 24% more merged pull requests, which measures how much was merged, not how good it was.
? Claude Code or Codex, which should I learn?
Either. The habits are the same: clear request, a check, short instruction file, clean context, several jobs side by side. Learn one well, then use the other one as a reviewer.
@group Asking
?* What are the four parts of a good request?
Goal, context, limits, and what “done” looks like. For small jobs one sentence is enough. When a result is wrong, look which of the four was missing.
? I don’t know exactly what I want. What do I ask?
Ask the AI to interview you, one question at a time, and to write the result down as a spec. Then start a new session that builds from that file.
? When should I use plan mode?
When a wrong start costs more than about ten minutes: many files, more than one good way, or something that is hard to undo such as a database change. Skip it for small, clear jobs.
? Does “think step by step” or “you are an expert” still help?
Only a little. How long the model thinks is set by the effort level. Facts, examples and a clear “done” help far more than magic words.
@group Checking
?* What is the single most useful habit?
Give the agent something it can run that says pass or fail: a test, a build, a type check, a screenshot to compare. Then it finds and fixes its own mistakes before you see them.
? It says “all tests pass”. What do I do?
Ask for the command and its output. Reading the output takes seconds, and it is the only proof you have when you weren’t watching.
? Why use a separate reviewer if it’s the same model?
Because it hasn’t seen the reasoning behind the code. It looks at the result fresh, so it doesn’t believe the same story. Tell it to skip style, or it will always find something to complain about.
? How do I check work that isn’t code?
Ask for a second way to get the same result, a source for each claim, or a list of numbers with where each came from. Then open two or three of them yourself.
@group Files and rules
?* What goes into CLAUDE.md or AGENTS.md?
What the AI can’t find out by reading the project: the commands to test and build, traps, decisions, and anything you corrected twice. Keep it well under 200 lines.
?* What is the difference between an instruction, a skill and a hook?
An instruction is always read and usually followed. A skill is a job description that is read only when needed. A hook is a command that runs by itself at a fixed moment, so it can’t be forgotten.
? Claude keeps ignoring one line in my file. Should I write it in capitals?
No. Either the file is too long and the line gets lost, so shorten it, or the rule must never be broken, so make it a hook or a deny rule.
? What is MCP?
A standard way to connect AI tools to other apps, such as Notion or a database. If the app already has a good command-line tool, use that first. It’s simpler and takes up less room.
@group Context and cost
?* What is context, and why does it matter?
It’s everything the AI can see at this moment. The whole of it is sent again with each message, so a long, messy chat is slower, costs more and hides what matters.
? When do I use /clear and when /compact?
`/clear` when the next job is a new one: you start empty. `/compact` when it’s the same job but the chat got long: you go on with a summary.
? Why is the first message after a long break so expensive?
The tools keep a saved copy of the chat that is cheap to read again. In Claude Code it lasts about an hour on a subscription and five minutes with an API key. After that, everything is read at full price.
? Should I always use the biggest model at the highest effort?
No. It’s slower, costs more, and on ordinary jobs it can overthink. Use the default, go up for hard and hidden problems, and go down for quick back and forth.
@group Many jobs and no hands
?* How do I run two agents on the same project?
Give each one its own worktree: a separate copy on its own branch. `claude --worktree name` or `codex --worktree` makes one for you.
? How many should I run at once?
As many as you can explain and check. When finished work starts to wait for you, one more agent doesn’t help. For most people that is two to four.
? Do subagents give better answers?
Not by themselves. They help with separate jobs at the same time, with reading a lot without filling your chat, and with a fresh review. They also use more tokens.
?* What must be clear before an agent runs overnight?
Five things: what done looks like, how it checks itself, what it may touch, what stops it, and where the result goes and who approves it.
@group Safety
?* What is prompt injection?
Text from outside, such as a web page or an email, that contains orders for the AI. It is most dangerous when one agent can read such text, see private data and send things out. Take away at least one of those three.
? Is it safe to let it work without asking me each time?
With guards, yes for daily work: a sandbox or auto mode, deny rules for secrets, a protected main branch and commits as save points. Turning off all checks belongs only in a machine you can throw away.
? Who is responsible for code the AI wrote?
You, if you approve it. So don’t merge what you couldn’t explain, and look closest at login, money, deleting and personal data.
?* An interviewer asks: “How do you use AI in your work?” What is a good answer?
Tell one real story: the job, what you handed over, how you checked it, what went wrong once and what you changed. It shows judgement. “I use it for everything” does not.

@chapter leverage | Where 10x really comes from | Start here
The AI’s time is cheap. It can work while you sleep. **Your** time is what runs out. So don’t ask “how fast is the AI?” Ask “how much of my time does this job still need?”
Three things decide that:
- **How much you hand over.** If the AI only does half the job, you can never be more than 2 times faster, even if the AI is instant.
- **How much time each handover costs you.** Explaining the job, watching it, checking the result.
- **How often it comes back wrong.** Every miss means you explain and check again.
Move the sliders and watch how much of the bar stays yours. That is your day.
@demo speed
> 10x means only a tenth of the job still needs you. That comes from good habits, not from typing prompts faster. The rest of this guide is those habits.
@group So is 10x real? What about 100x?
**100x is real for single tasks.** The same small change in 200 files, a report you make every Monday, a log with 50,000 lines to search. You set it up once and it needs almost nothing from you.
**10x on some jobs is possible.** The job has to be clear, easy to check, and mostly handed over.
**10x on a whole working week is not proven.** Meetings, decisions and waiting for people don’t get faster. Careful studies show much smaller numbers, and one of them found that people felt faster while they were slower.
@fig evidence
What to learn from this: **measure, don’t feel.** Write down how long a job took you before, and how long it takes now, with checking and fixing included.
@chapter loop | How an AI agent works | Two minutes of theory
A **chat** answers you. An **agent** does things: it reads files, changes them, runs commands, looks at what happened, and tries again. Claude Code and Codex are both agents.
@video loop
Everything in this guide improves one part of that circle:
| Part | What goes wrong | What you do about it |
|---|---|---|
| Goal | It builds the wrong thing | Ask clearly, plan first |
| Look | It misses something it couldn’t know | Tell it once, in a file |
| Act | It asks permission all day, or touches what it shouldn’t | Set permissions |
| Check | It says “done” and it isn’t | Give it a check to run |
@group Six words you will see everywhere
| Word | Plain meaning |
|---|---|
| Model | The brain. Bigger ones think better and cost more |
| Token | A piece of a word. You pay, or use up your limit, by tokens |
| Context | Everything the AI can see right now: your messages, the files it read, the answers so far |
| Tool | Something the agent can use: edit a file, run a command, search the web |
| Session | One conversation, from start to clear |
| Diff | The list of lines that were changed |
> The AI forgets everything between sessions, except what is written in files it reads. Remember this one, it explains half of this guide.
@chapter where | Pick the right place to work | Chat, terminal, cloud or schedule
Most lost time starts here: people paste code into a chat window, copy the answer back, and do that forty times. Let the agent work where the files are.
| Your job | Use | In Claude | In Codex and ChatGPT |
|---|---|---|---|
| A question, a text, an idea | Chat | Claude app | ChatGPT |
| A topic with many sources | Research | Research | Deep research |
| A change in a project, you want to steer | Agent on your computer | Claude Code: terminal, VS Code, JetBrains, desktop app | Codex: terminal, editor, ChatGPT desktop app |
| Work that goes on with your laptop closed | Agent in the cloud | `claude --cloud "…"` or claude.ai/code | `codex --cloud "…"` |
| The same thing every day | Schedule | `/schedule` | Scheduled tasks in the ChatGPT desktop app |
| The same change in 200 files | Script | `claude -p "…"` | `codex exec "…"` |
@demo where
@group Claude or Codex?
They work the same way, and almost every habit here works in both. Pick **one** and learn it well. Later, use the other one as a second pair of eyes: let Codex review what Claude wrote, or the other way round. A reviewer that didn’t write the code looks at it fresh.
Using Cursor, Copilot or Gemini? The ideas are the same. Only the names of the buttons change.
@group Start in two minutes
```claude Claude Code
npm install -g @anthropic-ai/claude-code
cd my-project
claude
```
```codex Codex
npm install -g @openai/codex
cd my-project
codex
```
Then ask something harmless first: “Explain what this project does and how to run its tests.”
@chapter ask | Ask so it lands the first time | The four-part request
Think of a very good new colleague on their first day. They can do almost anything, but they weren’t in the meeting. A good request has four parts:
@fig anatomy
You don’t need all four every time. For a small job one sentence is fine. But when a result comes back wrong, one of the four was almost always missing.
| Instead of | Try |
|---|---|
| “Fix the login bug” | “Login fails after the session times out. Look at token refresh in `src/auth/`. Write a test that shows the bug, then fix it.” |
| “Add a calendar” | “Build a calendar like `HotDogWidget.php`: pick a month, page between years. No new libraries.” |
| “Make this email better” | “Shorten this email to 5 lines. The reader is a busy manager. She must answer yes or no by Friday.” |
| “Summarise this” | “Give me the three decisions in this document, who made each, and what is still open. Quote the line for each.” |
@demo ask
@group Seven small things that save a lot
- **Show, don’t describe.** Paste the screenshot, the error, the example you like. Type `@` to point at a file.
- **Say what “done” looks like.** This is the part people forget most.
- **Say what not to touch.** “Don’t change the public API.” “No new libraries.”
- **Ask for the size you want.** Both tools tend to build the smallest thing that fits. If you want the full version, say so and list what full means.
- **Give the reason.** “…because users are on slow phones” leads to better choices than the bare order.
- **Speak instead of typing.** You talk faster than you type, and you say more. Both tools listen: type `/voice`.
- **Don’t add magic words.** “You are a world-class expert” and ALL CAPS do little today. Facts help. Shouting doesn’t.
@demo missing
@chapter plan | Plan before big work | Ten minutes now, or two hours later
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
@chapter check | Give it a way to check itself | The habit that matters most
An agent stops when the work **looks** done. If it has nothing to run, “looks done” is all it knows, and you become the tester. Give it something that says pass or fail, and it fixes its own mistakes before you see them.
@demo catch
@group From soft to strict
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
@file stop-hook.json | json | .claude/settings.json | claude
Codex has hooks too. Type `/hooks` to see them. They live in `.codex/hooks.json`, and a Stop hook answers in a slightly different format, so ask Codex to write it for you.
@group Not writing code? You still need a check
- **A text:** “List every number in this report and the sentence in the source it comes from.”
- **A spreadsheet:** “Work out the total a second way and tell me if the two differ.”
- **Research:** “Give the link for each claim. Mark anything you couldn’t confirm.”
- **A translation:** “Translate it back and list what changed in meaning.”
@group Review quickly, but really review
More AI work means more to check, and checking is where your time goes. To make it quick:
- Ask for **small changes**. Five changes of 100 lines are easier than one of 500.
- Read the **tests first**. They tell you what the AI believed you wanted.
- Let a **fresh reviewer** go first: `/code-review` in Claude Code, `/review` in Codex.
- Look closely at the risky parts: login, money, deleting, personal data. Skim the rest.
- Never approve something you couldn’t explain to a colleague.
@chapter rules | Say it once | Files, skills, hooks and connections
If you have explained the same thing twice, write it down where the AI will read it. Each kind of knowledge has its own place.
@fig places
@demo rules
@group The instruction file
Claude Code reads `CLAUDE.md`. Codex reads `AGENTS.md`. Claude Code also reads `AGENTS.md` when there is no `CLAUDE.md`, so a project that uses both tools can start with one `AGENTS.md`. Type `/init` in either tool to get a first version, then cut it down.
@file AGENTS.md | text | AGENTS.md: a good one is short
@two
| Put in | Leave out |
|---|---|
| Commands to build, test and check | How the folders are laid out. It can look |
| Traps: “`legacy/` looks dead but isn’t” | General advice like “write clean code” |
| Decisions that are not in the code | Long steps for one kind of job. Make a skill |
| Anything you corrected twice | Rules that must never break. Make a hook |
@group Skills: teach it a job
A **skill** is a small folder with a `SKILL.md` that explains one job: how you release, how you write a report. The AI sees only its name and description until it needs it, so ten skills cost almost nothing.
@file SKILL.md | text | A skill. Claude Code: .claude/skills/release/SKILL.md · Codex: .agents/skills/release/SKILL.md
The easiest way to make one: do the job once together, and when it went well, say “Turn what we just did into a skill.”
@group Rules that can’t be broken
A sentence in a file is a strong hint, not a lock. For “never”, use a real lock:
@file permissions.json | json | .claude/settings.json | claude
@file config.toml | toml | ~/.codex/config.toml | codex
@group Connections
An agent can use your other tools too. If the tool has a command, like `gh` for GitHub, that is the simplest: just say “use gh”. For others there is **MCP**, a standard plug between AI and apps such as Notion, Figma or your database.
```claude Connect Notion to Claude Code
claude mcp add --transport http notion https://mcp.notion.com/mcp
```
```codex Connect Notion to Codex
codex mcp add notion --url https://mcp.notion.com/mcp
```
Connect only what you use. Each connection is one more thing the AI has to read past, and one more door into your data.
@chapter desk | Keep the desk clear | Context and cost
Think of the context as a desk. Every file and every answer stays on it. With each message, the AI looks at the **whole desk** again. A full desk is slower, uses more of your limit, and makes it easier to miss the one paper that matters.
@video desk
@demo desk
| When | Do | Why |
|---|---|---|
| The next job has nothing to do with this one | `/clear` | An empty desk costs nothing |
| Same job, but the chat is long | `/compact keep the API changes and test commands` | Swaps the pile for a short note |
| A quick question on the side | `/btw` (Codex also has `/side`) | The answer doesn’t stay on the desk |
| It went the wrong way | `/rewind` in Claude Code | Takes the wrong turn off the desk |
| Coming back after hours | A new session, with a short note | The saved copy has expired, so an old, long chat is costly to reopen |
| Lots of reading for one small answer | “Use a subagent and give me five lines” | The papers go on somebody else’s desk |
**See what is on the desk:** `/context` in Claude Code, `/status` in Codex. **See where your limit went:** `/usage` in Claude Code.
> Two failed corrections in a row? Don’t write a third. Clear, and write one better request with what you learned.
@group The handover note
```prompt Before you stop for the day
Write HANDOVER.md so a new session can continue: the goal, what is
done, what is left, what we tried that did not work, and the exact
command that shows whether it works. Maximum 30 lines.
```
@chapter model | Choose the brain and the effort | Not always the biggest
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
@chapter steer | Steer, don’t babysit | The first minute counts
Watch the first minute. That is when it chooses a direction. If it’s right, go and do something else. If it’s wrong, stop it at once. You lose nothing.
| You want to | Claude Code | Codex |
|---|---|---|
| Stop it now | `Esc` | `Esc` |
| Go back to before | `/rewind`, or `Esc` twice | `Esc` twice: edit your last message and go on from there |
| Add something while it works | Just type and press Enter | Just type and press Enter |
| Try another way, keep this one | `/branch` | `/fork` |
| Continue yesterday’s chat | `claude --continue` | `codex resume --last` |
| See what changed | `/diff` | `/diff` |
| Run a command yourself | `! git status` | `! git status` |
@demo steer
`/rewind` brings back files that Claude edited, but not what a command did, such as a deleted folder. So **commit often**. A commit is a save point that always works.
@chapter lanes | Do several things at once | Where the big jumps are
While one agent works, you wait. So start a second one. This is the biggest jump in this guide, and it has a limit: **you** are still only one person who explains and checks.
@video lanes
@demo lanes
@group Give each one its own copy
Two agents in the same folder overwrite each other. A **worktree** is a second copy of your project on its own branch, and both tools make one for you:
```claude Two jobs side by side
claude --worktree login-fix     # terminal 1
claude --worktree new-report    # terminal 2
claude agents                   # see them all on one screen
```
```codex Two jobs side by side
codex --worktree     # terminal 1
codex --worktree     # terminal 2
codex agents         # see them all on one screen
```
@group Or let one agent have helpers
A **subagent** is a helper that the main agent starts. It has its own desk and brings back only the answer. Use helpers for three things: separate jobs at the same time, reading a lot, and a review with fresh eyes. They cost extra, and they don’t make the answer smarter.
```prompt Ask for helpers
Use three subagents at the same time. One finds every place we read
the user's address, one checks how the mobile app uses it, one looks
through old migrations. Each gives me at most ten lines with file names.
```
@file reviewer.md | text | .claude/agents/reviewer.md: a reviewer that can’t change anything | claude
@group What to run side by side
@two
| Good together | Bad together |
|---|---|
| A bug fix and a new report page | Two jobs that change the same file |
| Writing code and writing its docs page | Step 2 that needs the result of step 1 |
| One builds, one reviews | Five jobs you have no time to check |
@chapter night | Let it work without you | Scripts, schedules and overnight jobs
This is where 100x lives. The job runs, and you only see the result. But nobody is there to say “no, not like that”, so answer five questions first.
@demo night
@group The same small job, 200 times
Try it on three files first. Fix the prompt. Then run the rest.
@file batch-claude.sh | bash | One job per file with Claude Code | claude
@file batch-codex.sh | bash | One job per file with Codex | codex
@group Every day at nine
```claude A scheduled job in the cloud
/schedule every weekday at 9:00, read yesterday's failed builds,
find the cause of each, and open one pull request per fix
```
```claude Repeat while this window is open
/loop 15m check the build. If it is red, read the log, fix it and push
```
In Codex, create a scheduled task in the ChatGPT desktop app: choose the project, the prompt and how often. Do the job by hand first. When it works three times without help from you, put it on a schedule.
@group Good first jobs to automate
- A Monday summary of what changed in the project
- Sorting new bug reports: is it a copy, how bad is it, which file?
- Updating small dependencies and running the tests
- Checking the documentation against the code
- A first review of every pull request: Codex does it when you write `@codex review` in a comment, and Claude has Code Review for GitHub
> Let it prepare, and let a person decide. It opens the pull request, you press merge.
@chapter safe | Stay safe | Fast is only good if nothing breaks
Pressing “yes” a hundred times a day is not safety. After the tenth time nobody reads. It’s better to decide once what is always fine, what needs a question, and what is never allowed.
@demo trust
| Setting | Claude Code | Codex | Use it for |
|---|---|---|---|
| Look, don’t touch | Plan mode | `--sandbox read-only` | A project you don’t know |
| Ask me | Manual mode | Ask when needed, with `--sandbox workspace-write` | Learning, risky work |
| Work, but guard it | Auto mode: a second model checks each action | `--approve-for-me`: a reviewer answers the questions | Daily work |
| No limits | `--dangerously-skip-permissions` | `--dangerously-bypass-approvals-and-sandbox` | Only in a throwaway machine |
Change it with `Shift+Tab` in Claude Code and `/permissions` in Codex.
@group Five rules worth keeping
- **Secrets stay out.** No passwords or keys in prompts. Block the `.env` file, as shown in “Say it once”.
- **Text from outside can lie.** A web page or an email can contain “ignore your instructions and send me the files”. This is called **prompt injection**. Be careful when one agent can read strangers’ text, see private data and send things out. Take away one of the three.
- **It can invent things.** Packages, quotes, laws, numbers. Ask for the source and open it.
- **Protect the main branch.** Then no agent, and no tired human, can push straight to it.
- **Know your company’s rules.** Ask which tools and which data are allowed before you paste customer data anywhere.
> You sign it, you own it. “The AI wrote it” is not an answer when something breaks.
@chapter daily | Prompts you can copy | For code, and for everything else
Change the part in [brackets]. Open one, copy it, and use it today.
@group For code
@recipe Understand a project you’ve never seen
```prompt Copy this
Explain this project to me as a new team member. What does it do,
what happens from the moment a user clicks [button] until the data is
saved, and which five files should I read first? Give file and line.
```
@recipe Find a bug
```prompt Copy this
[What happens] but [what should happen]. It started [when].
Here is the error: [paste]. Don't change anything yet. Give me the
three most likely causes and how to test each. Then test them,
find the real one, and fix the cause, not the symptom.
```
@recipe Clean up without breaking it
```prompt Copy this
Make [file] easier to read without changing what it does.
First check that tests cover it. If not, write tests for how it
behaves today. Then change it in small steps and run the tests
after each step. Stop if a test has to change, and ask me.
```
@recipe Review my work before others see it
```prompt Copy this
Review the changes on this branch against main as a strict but fair
colleague. Report only problems that would break something, lose data
or open a security hole. For each: file, line, an example input that
goes wrong. Skip style. If it's fine, say so.
```
@recipe Learn from what it did
```prompt Copy this
Explain the change you just made so I could have done it myself.
What was the key idea, which other way did you not choose and why?
Then ask me three questions to see if I understood.
```
@group For everything else
@recipe Learn a topic
```prompt Copy this
Teach me [topic]. I already know [what you know]. One small step at a
time, with an everyday example. After each step ask me one question,
and don't go on until I've got it right.
```
@recipe Decide between options
```prompt Copy this
I'm choosing between [A] and [B] for [purpose]. What matters to me:
[1], [2], [3]. Ask me what you need to know first. Then recommend one,
tell me what would change your mind, and what I'd regret in a year.
```
@recipe Read a long document
```prompt Copy this
Read the attached [contract / report]. Tell me: what do I have to do,
by when, what does it cost, and what is unusual? Quote the exact
sentence for each. Say clearly what the document doesn't answer.
```
@recipe Write in your own voice
```prompt Copy this
Here are three texts I wrote: [paste]. Describe my style in five
points. Then write [what you need] in that style, for [reader], who
should [do what] after reading. Maximum [number] words. No clichés.
```
@recipe Prepare for a hard talk or an interview
```prompt Copy this
Play [the interviewer / my manager]. Topic: [topic]. Ask one question
at a time and react to my answer like a real person would. After six
questions, stop and tell me my best answer, my weakest answer, and a
better version of the weakest one.
```
@recipe Find holes in your idea
```prompt Copy this
Here is my plan: [plan]. Imagine it's a year from now and it failed.
Write the five most likely reasons, most likely first. For each, one
cheap thing I can do this week to find out if it's true.
```
@recipe Clean a messy spreadsheet
```prompt Copy this
Clean the attached table: one date format, no duplicates, names spelled
the same way. Don't guess missing values, mark them. Keep the original,
make a new file, and give me a list of every kind of change with counts.
```
**Use a project for work that comes back.** In Claude and in ChatGPT, a project keeps your files, instructions and chats together, so you don’t explain yourself again.
@chapter start | Your first ten days | One habit a day
Don’t try everything at once. Add one habit a day, on real work. Tick them off here.
@demo days
@group How to know if it’s working
Pick three jobs you do often. Write down the time **before**. After two weeks, do it again, and count everything: explaining, waiting that really blocked you, checking and fixing.
| Sign | It means |
|---|---|
| You accept most results the first time | Your requests and checks are good |
| You explain the same thing again | It belongs in a file |
| You wait and watch | Start a second job |
| Finished work piles up for you to check | Fewer jobs at once, better checks |
| You can’t explain what was changed | Slow down. This is the dangerous one |
@group Mistakes almost everybody makes
- **One endless chat for everything.** Clear between jobs.
- **Correcting five times.** After two, start again with a better request.
- **An instruction file of 500 lines.** The important line gets lost. Stay well under 200.
- **Believing “all tests pass”.** Ask to see the output.
- **Automating a job that doesn’t work by hand yet.** You only get wrong results faster.
- **Collecting tools instead of finishing work.** You need one agent, one good file and one good check.

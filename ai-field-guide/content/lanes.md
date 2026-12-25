= One pot on the stove, and you stand and wait for it to boil. A cook has three pots going, and only two hands.
While one agent works, you wait. So start a second one. This is the biggest jump in this guide, and it has a limit: **you** are still only one person who explains and checks.
```video lanes
```
@demo lanes
## Give each one its own copy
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
## Or let one agent have helpers
A **subagent** is a helper that the main agent starts. It has its own desk and brings back only the answer. Use helpers for three things: separate jobs at the same time, reading a lot, and a review with fresh eyes. They cost extra, and they don’t make the answer smarter.
```prompt Ask for helpers
Use three subagents at the same time. One finds every place we read
the user's address, one checks how the mobile app uses it, one looks
through old migrations. Each gives me at most ten lines with file names.
```
```file reviewer.md | text | .claude/agents/reviewer.md: a reviewer that can’t change anything | claude
```
## What to run side by side
| Good together | Bad together |
|---|---|
| A bug fix and a new report page | Two jobs that change the same file |
| Writing code and writing its docs page | Step 2 that needs the result of step 1 |
| One builds, one reviews | Five jobs you have no time to check |
```quiz You have four agents running. Three finished jobs wait for your review. What do you do?
* Review, and start nothing new | You are the narrow part now. A fifth agent only makes the pile higher.
- Start a fifth agent | It would also wait for you.
- Merge without looking | Then nobody has looked.
```
~ “I run jobs side by side that don’t touch the same files, each in its own worktree. The limit is me: when finished work waits for my review, one more agent doesn’t help.”
?* How do I run two agents on the same project?
Give each one its own worktree: a separate copy on its own branch. `claude --worktree name` or `codex --worktree` makes one for you.
? How many should I run at once?
As many as you can explain and check. When finished work starts to wait for you, one more agent doesn’t help. For most people that is two to four.
? Do subagents give better answers?
Not by themselves. They help with separate jobs at the same time, with reading a lot without filling your chat, and with a fresh review. They also use more tokens.
?+ When does a system with several agents go wrong?
When the parts depend on each other. Each agent decides something that the others don’t know. One agent with a good context is often better. Split only what is really separate.

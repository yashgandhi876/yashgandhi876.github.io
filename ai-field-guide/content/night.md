= You don’t leave a pan on the fire when you go to bed. A slow cooker with a timer is something else.
This is where 100x lives. The job runs, and you only see the result. But nobody is there to say “no, not like that”, so answer five questions first.
@demo night
## The same small job, 200 times
Try it on three files first. Fix the prompt. Then run the rest.
```file batch-claude.sh | bash | One job per file with Claude Code | claude
```
```file batch-codex.sh | bash | One job per file with Codex | codex
```
## Every day at nine
```claude A scheduled job in the cloud
/schedule every weekday at 9:00, read yesterday's failed builds,
find the cause of each, and open one pull request per fix
```
```claude Repeat while this window is open
/loop 15m check the build. If it is red, read the log, fix it and push
```
In Codex, create a scheduled task in the ChatGPT desktop app: choose the project, the prompt and how often. Do the job by hand first. When it works three times without help from you, put it on a schedule.
## Good first jobs to automate
- A Monday summary of what changed in the project
- Sorting new bug reports: is it a copy, how bad is it, which file?
- Updating small dependencies and running the tests
- Checking the documentation against the code
- A first review of every pull request: Codex does it when you write `@codex review` in a comment, and Claude has Code Review for GitHub
> Let it prepare, and let a person decide. It opens the pull request, you press merge.
```quiz Which job is ready to run every night by itself?
* One that worked three times by hand, with a check and a limit | Now it only repeats what you trust.
- One that nearly works | Then you get nearly right results every morning.
- A new idea, to save time | Try it by hand first.
```
~ “Before anything runs without me, I know five things: what done looks like, how it checks itself, what it may touch, what stops it, and who approves the result.”
?* What must be clear before an agent runs overnight?
Five things: what done looks like, how it checks itself, what it may touch, what stops it, and where the result goes and who approves it.
? The same change in 200 files. How do you go about it?
Write one request and try it on three files. Fix the request until all three are right. Then run it once per file in a script, and check all of them with a test or a search.
?+ What do you log when agents run alone?
What they were asked, which tools they used, what they changed, what it cost and how the check ended. Without that, nobody can find out later why something happened.

= A cook with a clean table works faster than one with yesterday’s dishes on it. The AI’s table is called the **context**, and chapter 2 shows how it is measured.
Think of the context as a desk. Every file and every answer stays on it. With each message, the AI looks at the **whole desk** again. A full desk is slower, uses more of your limit, and makes it easier to miss the one paper that matters.
```video desk
```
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
## The handover note
```prompt Before you stop for the day
Write HANDOVER.md so a new session can continue: the goal, what is
done, what is left, what we tried that did not work, and the exact
command that shows whether it works. Maximum 30 lines.
```
```quiz You fixed a bug in a long chat. Now you want a text for a newsletter. What first?
* `/clear` | The bug has nothing to do with the newsletter.
- Just ask | It reads the whole bug again with every message.
- Switch to a bigger model | It would read the same old papers, at a higher price.
```
~ “With every message the model reads the whole context again. So I clear between jobs, shorten long chats, let helpers read a lot, and write what must stay into a file.”
?* What is context, and why does it matter?
It’s everything the AI can see at this moment. The whole of it is sent again with each message, so a long, messy chat is slower, costs more and hides what matters.
? When do I use `/clear` and when `/compact`?
`/clear` when the next job is a new one: you start empty. `/compact` when it’s the same job but the chat got long: you go on with a summary.
? Why is the first message after a long break so expensive?
The tools keep a saved copy of the chat that is cheap to read again. In Claude Code it lasts about an hour on a subscription and five minutes with an API key. After that, everything is read at full price.
?+ What is prompt caching?
The provider keeps the already processed beginning of a prompt for a while. If the next request begins with exactly the same text, that part is much cheaper and faster. So put what never changes first, and what changes last.

= You don’t post a letter to somebody in the same room. Pick the place where the work is.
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
## Claude or Codex?
They work the same way, and almost every habit here works in both. Pick **one** and learn it well. Later, use the other one as a second pair of eyes: let Codex review what Claude wrote, or the other way round. A reviewer that didn’t write the code looks at it fresh.
Using Cursor, Copilot or Gemini? The ideas are the same. Only the names of the buttons change.
## Start in two minutes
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
~ “A question goes to a chat. Work on files goes to an agent that sits where the files are. Long, clear jobs go to the cloud, and repeated ones into a schedule or a script.”
?* What is the difference between a chat and an agent?
A chat gives you an answer. An agent works in a loop: it reads, acts, looks at the result and tries again until the goal is reached. Claude Code and Codex are agents.
? Claude Code or Codex, which should I learn?
Either. The habits are the same: clear request, a check, short instruction file, clean context, several jobs side by side. Learn one well, then use the other one as a reviewer.
?+ When would you not use AI at all?
When explaining takes longer than doing, when nobody can check the result, when the data may not leave the company, or when you want to learn the thing yourself.

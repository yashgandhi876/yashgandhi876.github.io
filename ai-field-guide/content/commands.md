| I want to | Claude Code | Codex |
|---|---|---|
| Start in this folder | `claude` | `codex` |
| Continue the last chat | `claude --continue` | `codex resume --last` |
| Choose an older chat | `/resume` | `/resume` |
| Make a first instruction file | `/init` | `/init` |
| Plan before changing anything | `/plan` | `/plan` |
| Keep going until something is true | `/goal` | `/goal` |
| Change the model | `/model` | `/model` |
| Change how long it thinks | `/effort` | `/model`, then choose the effort |
| Faster answers, more usage | `/fast` | `/fast` |
| Start fresh | `/clear` | `/clear` |
| Shorten a long chat | `/compact` | `/compact` |
| Ask something on the side | `/btw` | `/btw` or `/side` |
| Try another way in a copy | `/branch` | `/fork` |
| Go back | `/rewind` | `Esc` twice |
| Stop now | `Esc` | `Esc` |
| Point at a file | `@` | `@` |
| Run a command myself | `!` | `!` |
| See what fills the chat | `/context` | `/status` |
| See what changed | `/diff` | `/diff` |
| Review the change | `/code-review` | `/review` |
| Look for security holes | `/security-review` | `/review` with “only security” |
| Run the app and look at it | `/verify` | Ask it to run the app |
| Set permissions | `/permissions` or `Shift+Tab` | `/permissions` |
| See skills | `/skills` | `/skills` |
| See hooks | `/hooks` | `/hooks` |
| See connections | `/mcp` | `/mcp` |
| Talk instead of type | `/voice` | `/voice` |
| A separate copy of the project | `claude --worktree name` | `codex --worktree` |
| See all my agents | `claude agents` | `codex agents` |
| Run once in a script | `claude -p "…"` | `codex exec "…"` |
| Send a job to the cloud | `claude --cloud "…"` | `codex --cloud "…"` |
| Do it again every 15 minutes | `/loop 15m …` | Scheduled task in the desktop app |
| Do it every day | `/schedule` | Scheduled task in the desktop app |
| Bring settings over from the other tool | `/import codex` | `/import` |
| Something is broken | `/doctor` | `codex doctor` |

= You tell a new colleague once where the key is. You don’t tell them every morning.
If you have explained the same thing twice, write it down where the AI will read it. Each kind of knowledge has its own place.
@fig places
@demo rules
## The instruction file
Claude Code reads `CLAUDE.md`. Codex reads `AGENTS.md`. Claude Code also reads `AGENTS.md` when there is no `CLAUDE.md`, so a project that uses both tools can start with one `AGENTS.md`. Type `/init` in either tool to get a first version, then cut it down.
```file AGENTS.md | text | AGENTS.md: a good one is short
```
| Put in | Leave out |
|---|---|
| Commands to build, test and check | How the folders are laid out. It can look |
| Traps: “`legacy/` looks dead but isn’t” | General advice like “write clean code” |
| Decisions that are not in the code | Long steps for one kind of job. Make a skill |
| Anything you corrected twice | Rules that must never break. Make a hook |
## Skills: teach it a job
A **skill** is a small folder with a `SKILL.md` that explains one job: how you release, how you write a report. The AI sees only its name and description until it needs it, so ten skills cost almost nothing.
```file SKILL.md | text | A skill. Claude Code: .claude/skills/release/SKILL.md · Codex: .agents/skills/release/SKILL.md
```
The easiest way to make one: do the job once together, and when it went well, say “Turn what we just did into a skill.”
## Rules that can’t be broken
A sentence in a file is a strong hint, not a lock. For “never”, use a real lock:
```file permissions.json | json | .claude/settings.json | claude
```
```file config.toml | toml | ~/.codex/config.toml | codex
```
## Connections
An agent can use your other tools too. If the tool has a command, like `gh` for GitHub, that is the simplest: just say “use gh”. For others there is **MCP**, a standard plug between AI and apps such as Notion, Figma or your database.
```claude Connect Notion to Claude Code
claude mcp add --transport http notion https://mcp.notion.com/mcp
```
```codex Connect Notion to Codex
codex mcp add notion --url https://mcp.notion.com/mcp
```
Connect only what you use. Each connection is one more thing the AI has to read past, and one more door into your data.
```quiz “Never read the file with our passwords.” Where does this rule belong?
* In a deny rule | A lock, not a request.
- In CLAUDE.md or AGENTS.md, in capitals | It is followed nearly always. “Nearly” isn’t enough here.
- In every request | You will forget it once.
```
~ “What is true for every job goes into the instruction file. One kind of job becomes a skill. What must always or never happen becomes a hook or a deny rule. What lives in another app gets a connection.”
?* What goes into CLAUDE.md or AGENTS.md?
What the AI can’t find out by reading the project: the commands to test and build, traps, decisions, and anything you corrected twice. Keep it well under 200 lines.
?* What is the difference between an instruction, a skill and a hook?
An instruction is always read and usually followed. A skill is a job description that is read only when needed. A hook is a command that runs by itself at a fixed moment, so it can’t be forgotten.
? Claude keeps ignoring one line in my file. Should I write it in capitals?
No. Either the file is too long and the line gets lost, so shorten it, or the rule must never be broken, so make it a hook or a deny rule.
?+ Why not put everything into one big instruction file?
It is read with every message. It costs tokens, and the important line gets lost between the others.

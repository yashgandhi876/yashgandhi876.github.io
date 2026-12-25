= You don’t hold the steering wheel of a train. But you do look at the first signal, to see if it takes the right track.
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
~ “I watch the first minute, because that is when it picks a direction. If it is wrong I stop at once. After two failed corrections I clear and write a better request.”
?* The AI goes the wrong way. What do you do?
Stop it at once, and say what is wrong in one sentence. If two corrections don’t help, start clean with what you learned. More messages in a messy chat make it worse.
? How do you get back to a state that worked?
With commits. Tools can take back the files they edited, but not what a command did. A commit before each job is a save point that always works.
?+ How much should you let an agent do without asking?
As much as you can undo and check. Reading, tests and changes in an own copy need no question. Sending, deleting and anything live do.

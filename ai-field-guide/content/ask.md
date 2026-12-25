= Ask a taxi driver for “somewhere nice” and you get somewhere. Give the street, what to avoid and when you must be there, and you arrive.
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
## Seven small things that save a lot
- **Show, don’t describe.** Paste the screenshot, the error, the example you like. Type `@` to point at a file.
- **Say what “done” looks like.** This is the part people forget most.
- **Say what not to touch.** “Don’t change the public API.” “No new libraries.”
- **Ask for the size you want.** Both tools tend to build the smallest thing that fits. If you want the full version, say so and list what full means.
- **Give the reason.** “…because users are on slow phones” leads to better choices than the bare order.
- **Speak instead of typing.** You talk faster than you type, and you say more. Both tools listen: type `/voice`.
- **Don’t add magic words.** “You are a world-class expert” and ALL CAPS do little today. Facts help. Shouting doesn’t.
@demo missing
```quiz “Make the report better.” Which one addition helps most?
* “My manager must decide in two minutes if we hire someone. One page, only numbers from the report.” | Now it knows the reader, the purpose, the limit and when it is done.
- “You are the best writer in the world.” | It doesn’t add one fact about your job.
- “PLEASE be very careful!!!” | Careful about what?
```
~ “A good request has a goal, the context it can’t know, the limits, and what done looks like. If a result is wrong, I look which of the four was missing, before I blame the model.”
?* What are the four parts of a good request?
Goal, context, limits, and what “done” looks like. For small jobs one sentence is enough. When a result is wrong, look which of the four was missing.
?* What is few-shot prompting?
You show two or three examples of input and wanted output before the real case. The model continues the pattern. It works better than describing a format in words. Without examples it is called zero-shot.
? Does “think step by step” or “you are an expert” still help?
Only a little. How long the model thinks is set by the effort level. Facts, examples and a clear “done” help far more than magic words.
? What is a system prompt?
Instructions that the app gives the model before the user says anything: its job, its limits, its tone. Users don’t see it, but don’t keep secrets in it, because it can leak.
?+ How do you make a model answer in a fixed format, such as JSON?
Give it a schema through the structured output of the API, not only a sentence. Then still check the result in code, because the form can be right and the content wrong.

= A good recipe is written down once and cooked a hundred times.
Change the part in [brackets]. Open one, copy it, and use it today.
## For code
```recipe Understand a project you’ve never seen
Explain this project to me as a new team member. What does it do,
what happens from the moment a user clicks [button] until the data is
saved, and which five files should I read first? Give file and line.
```
```recipe Find a bug
[What happens] but [what should happen]. It started [when].
Here is the error: [paste]. Don't change anything yet. Give me the
three most likely causes and how to test each. Then test them,
find the real one, and fix the cause, not the symptom.
```
```recipe Clean up without breaking it
Make [file] easier to read without changing what it does.
First check that tests cover it. If not, write tests for how it
behaves today. Then change it in small steps and run the tests
after each step. Stop if a test has to change, and ask me.
```
```recipe Review my work before others see it
Review the changes on this branch against main as a strict but fair
colleague. Report only problems that would break something, lose data
or open a security hole. For each: file, line, an example input that
goes wrong. Skip style. If it's fine, say so.
```
```recipe Learn from what it did
Explain the change you just made so I could have done it myself.
What was the key idea, which other way did you not choose and why?
Then ask me three questions to see if I understood.
```
## For everything else
```recipe Learn a topic
Teach me [topic]. I already know [what you know]. One small step at a
time, with an everyday example. After each step ask me one question,
and don't go on until I've got it right.
```
```recipe Decide between options
I'm choosing between [A] and [B] for [purpose]. What matters to me:
[1], [2], [3]. Ask me what you need to know first. Then recommend one,
tell me what would change your mind, and what I'd regret in a year.
```
```recipe Read a long document
Read the attached [contract / report]. Tell me: what do I have to do,
by when, what does it cost, and what is unusual? Quote the exact
sentence for each. Say clearly what the document doesn't answer.
```
```recipe Write in your own voice
Here are three texts I wrote: [paste]. Describe my style in five
points. Then write [what you need] in that style, for [reader], who
should [do what] after reading. Maximum [number] words. No clichés.
```
```recipe Prepare for a hard talk or an interview
Play [the interviewer / my manager]. Topic: [topic]. Ask one question
at a time and react to my answer like a real person would. After six
questions, stop and tell me my best answer, my weakest answer, and a
better version of the weakest one.
```
```recipe Find holes in your idea
Here is my plan: [plan]. Imagine it's a year from now and it failed.
Write the five most likely reasons, most likely first. For each, one
cheap thing I can do this week to find out if it's true.
```
```recipe Clean a messy spreadsheet
Clean the attached table: one date format, no duplicates, names spelled
the same way. Don't guess missing values, mark them. Keep the original,
make a new file, and give me a list of every kind of change with counts.
```
**Use a project for work that comes back.** In Claude and in ChatGPT, a project keeps your files, instructions and chats together, so you don’t explain yourself again.
```quiz Which part of these prompts must you never leave out?
* The part in [brackets] | That is your situation. Without it you get an answer for everybody, and so for nobody.
- The word “please” | It does no harm, and it isn’t needed.
- The first line, exactly as written | Say it in your own words.
```
~ “I keep prompts that worked, for work that comes back. Each one says what to look at, what to leave alone, and how to show that it’s right.”
?* Give an example of a prompt that you use often.
For a bug: what happens, what should happen, since when, and the error text. “Don’t change anything yet. Name the three most likely causes and how to test each.” It stops the first guess from becoming the fix.
? How do you use AI to learn, and not only to get things done?
Let it teach in small steps and ask you questions, and write the solution yourself first. After it did something, let it explain the key idea and the way it didn’t choose.
?+ Is prompt engineering still a skill?
The tricks matter less with each new model. What stays is thinking clearly: what do I want, what does the other side not know, and how will I check it?

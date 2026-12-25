= A coding round is not a silent exam. Think of it as solving a problem next to a colleague. If they cannot hear your thinking, they can only mark the final code.
The problems and patterns belong in their own guide. This chapter is about how to **behave** while you solve one.
## How to spend 45 minutes
@fig codingtime
These are rough times. The common mistake is to skip the first two blocks, start typing at once and solve the wrong problem.
## What to say in each step
| Step | What you do | Words you can use |
|---|---|---|
| Ask | Repeat the problem, ask about odd cases | “So I get a list and return one number. Can the list be empty?” |
| Example | Do a small one by hand | “For 2, 7, 11 and a target of 9, I return the first two.” |
| Plan | Simple way first, then a better way | “I can check every pair. That is slow for a big list. If I remember what I saw, one pass is enough.” |
| Agree | Check before typing | “Does this sound fine, or should I look further?” |
| Code | Say what each block is for | “This part remembers the numbers I have seen.” |
| Test | Walk through with a real value | “Let me run it with an empty list.” |

@demo order
## Listen to a full round
Here is the whole round in short. The problem is a common one for beginners: **find two numbers in a list that add up to a target.** Read it aloud, both parts.
```talk
They: You get a list of numbers and a target. Return the two numbers that add up to the target.
You: So for the list 2, 7, 11 and the target 9, I return 2 and 7. Is that right?
Why: You repeat the problem with an example, so a mistake shows up now and not in 20 minutes.
They: Yes.
You: Can the list be empty? And is there always an answer?
Why: These are the odd cases. Two good questions are enough.
They: It can be empty. If there is no answer, return nothing.
You: The simple way is to try every pair. With ten numbers that is fine. With a million it is far too slow.
Why: You say the simple way first. Now you have something that works.
You: When I am at 7, I know that I need 2. If I remember the numbers I have passed, I can check at once if 2 was there. So one walk through the list is enough. Does that sound fine?
Why: You explain the better idea in plain words and check before you type.
They: Good. Go ahead.
You: I keep a set called seen. For each number I look for its partner in seen. If it is there, I am done. If not, I add the number.
Why: You say what each part is for while you write it.
You: Let me test it. Start with 2: the partner is 7, not seen, so I add 2. Next is 7: the partner is 2, and I have seen it. I return 2 and 7. For an empty list the loop never runs, so I return nothing.
Why: You run a normal case and an odd case by hand, without being asked.
They: What does it cost?
You: One walk through the list, so time grows with the list. In the worst case I remember every number, so memory does too.
```
Notice how little of this is code. Most of it is a normal conversation.
## How to think out loud without rambling
Say **what** you are deciding and **why**, not every key that you press. If you need silence, ask for it: “Give me a minute to think, then I will explain.” That is completely fine.

```compare
Now I write for, int i equals zero, i less than n...
I will go through the list once. For each number I check if its partner has already come.
```
## It is normal to do worse when watched
In a [2020 study](https://news.ncsu.edu/?p=509799) with 48 computer science students, those who solved a problem on a whiteboard while being watched scored less than half as well as those who solved it alone. It was a small study with students, but the lesson is useful: being watched is a separate skill, so practise it. Solve problems with a friend on a call, or record yourself.
## When you are stuck
@fig stuck
> A hint is not a failure. Interviewers often plan to give one. Say what you understood from it, then use it.

## You are in the round. What do you do?

```quiz Ten minutes in, you see that your plan is wrong.
- Quietly delete everything and start again | They see a blank screen and do not know why.
* “This fails when a number repeats. Let me go back a step and change what I store.” | Finding your own mistake is a strong sign.
- Keep going and hope they do not notice | They have seen this problem many times. They noticed.
```

```quiz You have seen this exact problem before.
* “I have seen this one. I am happy to solve it, or take another.” | It costs little and builds trust.
- Pretend to discover the answer | Perfect code with no thinking looks strange, and the follow-up questions will show it.
- Type the answer in silence | You lose the marks for how you think.
```

```quiz Five minutes are left and the code does not work.
- Keep typing until the time ends | They will have nothing to write about your thinking.
* Say what works, what fails, and how you would fix it | A clear explanation can still earn a good part of the marks.
- Say sorry several times | It uses up the time you need to explain.
```

?* Can you explain your approach before you code?
**What they want to know:** Do you plan, and can I follow you?
**How to answer:** The simple way and its cost, then the better way and why it is better. Two or three sentences.
**Avoid:** “I will just code it and you will see.”
?* What is the time and space cost of your solution?
**What they want to know:** Do you understand what you wrote?
**How to answer:** Say what grows. “I pass over the list once, so time grows with the list. I may store every number, so memory does too.”
**Avoid:** Guessing a formula without a reason.
?* Can you do better?
**What they want to know:** Can you find the slow part?
**How to answer:** Name the slowest part first. “The inner loop looks for something I have already seen. I can remember it instead.” If you think it is the best possible, say why.
**Avoid:** Changing things at random.
?+ How would you test this?
**What they want to know:** Do you think about what can go wrong?
**How to answer:** A normal case, an empty one, a single item, repeated items and a very large one.
**Avoid:** Only running the example that was given.
?+ What if the data does not fit in memory?
**What they want to know:** Can you change your plan when the rules change?
**How to answer:** Say which part of your plan breaks. Then process it in pieces and join the results.
**Avoid:** Starting again as if it were a new problem.
?+ I do not think that this line is right. Can you check it?
**What they want to know:** How do you take a correction?
**How to answer:** “Let me check it with an example”, then run through it. If they are right, say so and fix it. If not, show why, politely.
**Avoid:** Changing the line at once without checking. Sometimes the line is right.

## You are ready when you can
```can
Follow the six steps on a new problem without skipping one
Solve a problem aloud while someone watches
Say one useful sentence when I am stuck
```

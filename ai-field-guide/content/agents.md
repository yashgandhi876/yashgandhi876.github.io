= A travel guide in a book tells you which train to take. A travel **agent** looks at the timetable, books the seat, sees that the train is full, and tries the next one. A chat gives text. An **agent** acts, looks at what happened, and goes on.
## The circle
```video loop
```
Everything about working with agents improves one part of this circle:
| Part | What goes wrong | What you do about it |
|---|---|---|
| Goal | It builds the wrong thing | Ask clearly, plan first |
| Look | It misses something it couldn’t know | Tell it once, in a file |
| Act | It asks permission all day, or touches what it shouldn’t | Set permissions |
| Check | It says “done” and it isn’t | Give it a check to run |
## How can a text machine do things?
It can’t. It **writes** that it wants to use a tool, and your program does it:
```show One round
1. You tell the model: there is a tool find_order(number)
2. Rhea asks:           “Where is order 7?”
3. The model writes:    use find_order with number = 7
4. YOUR program runs it and sends back: “sent on Monday, parcel P88”
5. The model reads that, and asks for the next tool or answers
```
This is called **tool use** or function calling. Your program decides what really happens. So that is also the place for limits.
## Be the agent
You are the model now. Choose the next step.
@demo agent
## Words you will meet
| Word | Plain meaning |
|---|---|
| Tool | something the agent can use: a search, a file, a command, an API |
| **MCP** | a standard plug between AI apps and tools. Build the tool once, and many apps can use it |
| Subagent | a helper with an own context, that brings back only the result |
| Guardrail | a rule outside the model: what is blocked, what a person must approve |
| Workflow | fixed steps, some of them done by a model |
> Fixed steps known in advance? Then build a workflow, not an agent. It is cheaper, faster and easier to test. An agent is for jobs where nobody knows the steps before.
```quiz The model writes: use delete_customer with id = 12. What happens to customer 12?
* Nothing, until your program runs the tool | That is where you ask a person first.
- The customer is gone | The model can only write text.
- The model asks the database directly | It has no connection of its own.
```
```quiz Every invoice goes through the same three steps: read, check the total, save. What do you build?
* A workflow with three fixed steps | The way is known. A model may help in step one.
- An agent that decides the way | It would find the same way, slower and sometimes not.
- Three agents that talk to each other | More parts, more misunderstandings.
```
~ “An agent is a model in a loop with tools. It decides the next step, my program runs the tool, and the result goes back into the context, until the goal is reached or a limit stops it. If the steps are known, I build a plain workflow.”
?* What is an AI agent?
A model that works towards a goal in a loop: it chooses a tool, reads the result and decides what comes next. A chat only answers.
?* How does function calling work?
You describe your functions to the model with names and parameters. It answers with “call this one with these values”. Your code checks and runs it and gives the result back. The model never runs anything itself.
?* What is MCP?
The Model Context Protocol, an open standard for connecting AI apps with tools and data. A tool with an MCP server can be used by many apps, without a special connection for each. If an app already has a good command-line tool, that is often simpler.
? Agent or workflow?
Workflow if the steps are known: cheaper and predictable. Agent if the way depends on what is found, such as searching for a bug.
? How do you stop an agent that runs in circles?
With limits outside the model: number of steps, time, money. And with a check that says clearly whether the goal is reached.
? What makes a good tool for an agent?
A clear name, a sentence about when to use it, few parameters, short results, and error texts that say what to do next. The agent only knows what you write there.
? What is memory in an agent?
Notes outside the model. It writes down what matters, and the app puts it into the context again later. Without that, each session starts empty.
?+ Your agent has 80 tools and picks the wrong ones. What do you do?
Fewer and clearer tools, or show only those that fit the job. Merge similar ones. Each description takes room in the context, and similar names confuse the model, as they would confuse a person.

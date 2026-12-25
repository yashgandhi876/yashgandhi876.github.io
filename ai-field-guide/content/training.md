= First the pupil reads the whole library. Then a teacher shows how good answers look. At the end people say which of two answers they like better. That is how a chat model is made.
## From library to assistant
@demo stages
| Step | What it learns from | What it can do afterwards |
|---|---|---|
| **Pre-training** | enormous amounts of text | continue any text. It knows a lot, but it doesn’t help |
| **Instruction tuning** | many questions with good answers | answer instead of continue |
| **Preference training** (RLHF) | which of two answers is better | be useful, polite and careful |
| **Practice with checkable tasks** | mathematics, code: right or wrong | think in steps, use tools |
The first step is by far the most expensive: thousands of special chips for months.
RLHF means **reinforcement learning from human feedback**. People, and today also other models with written rules, judge answers, and the model is pushed towards the better ones.
## Thinking before answering
**Reasoning models** write down notes for themselves first, try a way, look at it again, and only then answer. That costs time and tokens and helps with hard problems. How long they think can usually be set: this is the effort level in chapter 16.
## The end of its knowledge
The reading ends on some day, the **knowledge cutoff**. What came later, the model doesn’t know, unless it searches the web or you tell it.
```lab It only knows what it read
learn the boss of the tea shop is omar. omar likes green tea.
write the boss of the tea shop is
learn the boss of the tea shop is zoya. the boss of the tea shop is zoya.
write the boss of the tea shop is
```
## Teach it, or tell it?
Your company has 500 pages of rules. There are three ways to bring them to the model:
| Way | What happens | Take it for |
|---|---|---|
| Put it into the prompt | it reads it each time | a few pages |
| Search and add (RAG) | it gets only the pages that fit | much knowledge that changes |
| **Fine-tuning** | you train it further on your examples | a style, a format, a special kind of task |
! Fine-tuning teaches **how**, not **what**. It is a poor way to store facts: they get old, you can’t delete a single one, and the model still mixes things up.
```task g1 | The model learned an old price. Teach it the new one so that it wins: after “tea costs” it must have seen “four” more often than “three”.
given: learn tea costs three euros.
state: then
then: write tea costs --words=1
hint: One new sentence only makes it equal, and then the first one wins.
sol:
learn tea costs four euros. tea costs four euros.
```
```quiz Your support bot should always know today’s prices. What do you do?
* Look them up in the database and put them into the prompt | Always fresh, and you can check them.
- Fine-tune it on the prices every night | Expensive, slow, and it can still mix them up.
- Take a model with more parameters | It doesn’t know your prices either.
```
~ “Pre-training on text gives knowledge and language. Instruction tuning and RLHF make it an assistant. It knows nothing after its cutoff. For company knowledge I start with the prompt and RAG, and use fine-tuning for style or format.”
?* How is a model like ChatGPT or Claude trained?
First it learns to predict text from huge amounts of it. Then it is trained with examples of good answers. Then with judgements about which answer is better, and with tasks whose result can be checked.
?* RAG or fine-tuning: when do you use which?
RAG for knowledge, mostly if it changes or needs a source. Fine-tuning for behaviour: a tone, a format, a narrow task done very often. Try a good prompt first. You can also combine them.
?* What is RLHF?
Reinforcement learning from human feedback. People compare answers, a reward model learns their taste, and the language model is trained to get better marks.
? What is a knowledge cutoff?
The day when the training text ends. Later things are unknown to the model. Search or documents in the prompt fill the gap.
? What is a reasoning model?
A model trained to think in steps before it answers. It is better at mathematics, code and planning. It is slower and costs more, so don’t use it for simple jobs.
? What is overfitting?
A model has learned its examples by heart and fails with new ones, like a pupil who only knows last year’s exam. You find it by testing with examples it has never seen.
? What is distillation?
A small model learns from the answers of a big one. It keeps much of the quality for its task and is faster and cheaper.
?+ What is LoRA?
A cheap way of fine-tuning. The big model stays as it is, and only small extra matrices are trained. They take little space, and you can swap them.

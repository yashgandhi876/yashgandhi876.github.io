= Your phone suggests the next word while you type. A **language model** does the same, only very, very well: it looks at everything written so far and says which word probably comes next. Then it adds that word and starts again.
ChatGPT, Claude and Gemini are apps around such models. “Large language model”, or **LLM**, means one that learned from an enormous amount of text.
## A small model, inside this page
You can train one here. It is tiny, but it is real: it counts which word followed which. You give it commands, one per line.
```lab It reads, then it predicts
learn the cat sat on the mat. the cat ate the fish. the dog sat on the sofa.
next the
next the cat
write the --words=8
```
After “the” it has seen five different words, and “cat” most often. So “cat” gets the highest chance. `write` always takes the most likely word and goes on from there.
| Command | What it does |
|---|---|
| `learn the cat sat.` | lets the model read this text |
| `next the cat` | shows the chances for the next word |
| `write the cat --words=6` | continues the text. Also `--temperature=1 --seed=2` (chapter 3) |
| `tokens I love tea` | cuts a text into tokens (chapter 2) |
| `window 40`, `say …`, `desk` | shows what the model can still see (chapter 2) |
| `near refund` | finds words with a similar meaning (chapter 5) |
| `note shipping: …`, `search …`, `ask …` | answers from your notes (chapter 6) |
## What the big ones do differently
Our model looks at the last two words. A large model looks at thousands of pages at once, and it doesn’t count words. It has billions of numbers, called **weights** or parameters, that were set during training.
The building plan of nearly all of them is the **transformer**. Its main idea is **attention**: for each word, the model asks which other words matter for it. In “The cup fell off the table because **it** was wet”, attention connects “it” with “table” or “cup”.
| | Our small model | A large model |
|---|---|---|
| Looks back | 2 words | up to hundreds of thousands of tokens |
| Learned from | one line | a large part of the public text of the world |
| Knows by | counting | billions of weights |
| Can | continue sentences it saw | also handle sentences nobody ever wrote |
> A model doesn’t look anything up. It has no list of facts inside. It continues text in the way that is most likely after its training. That explains both its strengths and its mistakes.
```task m1 | Teach the model so that after “i drink” it has seen “tea” two times and “coffee” once. Then show the chances for the next word.
state: then
then: next i drink
hint: `learn i drink tea. i drink tea. i drink coffee.`
sol:
learn i drink tea. i drink coffee. i drink tea.
next i drink
```
```task m2 | The model has read two sentences about tea. Let it continue “green tea” with at most 5 words.
given: learn green tea is healthy. black tea is strong.
state: both
hint: `write`, with `--words=5`
sol:
write green tea --words=5
```
```quiz Why does our model write “the cat sat on the mat” and not “the cat sat on the sofa”?
* After “on the” both were seen once, and it takes the first one | It only knows what followed what. It has no idea what a cat likes.
- It knows that cats sit on mats | It knows nothing about cats. It has counted words.
- It looked at a picture | There are none. Large models may also read pictures, but this one doesn’t.
```
~ “An LLM predicts the next token from everything before it, one after the other. It is a transformer: attention lets each token look at the others. What it knows is spread over billions of weights, not stored as a list of facts.”
?* What is a large language model?
A very large neural network that was trained to predict the next piece of text. By repeating that, it can answer, translate, summarise and write code.
?* What is the difference between AI, machine learning, deep learning and generative AI?
AI is the whole field. Machine learning means learning from examples instead of fixed rules. Deep learning does it with large neural networks. Generative AI is the part that makes new text, pictures or sound.
?* What is a transformer, in simple words?
A building plan for neural networks. It looks at all tokens at the same time and uses attention to decide which ones matter for each other. That made training on huge amounts of text possible.
? What is attention?
For each token, the model computes how much every other token matters, and mixes their information in that proportion. So “it” can take its meaning from “the table” ten words earlier.
? What are parameters or weights?
The numbers inside the network. Training sets them bit by bit, so that the predictions get better. More of them can hold more, but cost more to run.
? Does an LLM understand what it says?
People argue about it. It has clearly learned a lot about how things relate, because it solves new problems. But it can also be confidently wrong in ways a person wouldn’t be. So judge the result, not the feeling.
?+ Why does it write word by word, and not the whole answer at once?
It was trained to predict one next token. Each new token becomes part of the input for the following one. That is also why you see the answer appear bit by bit.

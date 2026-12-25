Read this the evening before.
## How it works, in six lines
- A model predicts the **next token**, again and again.
- It writes what is **likely**, not what was checked.
- It sees only the **context window**, and remembers nothing between calls.
- **Embeddings** put meanings on a map. **RAG** searches there and adds the pages to the prompt.
- An **agent** is a model in a loop with tools. Your program runs the tools.
- **Evals** tell you if a change made it better.
## Words you must be able to explain
| Word | In one line |
|---|---|
| token | piece of a word, about four letters in English |
| transformer, attention | each token looks at the ones that matter for it |
| temperature | how bold the choice of the next token is |
| hallucination | sounds right, isn’t |
| pre-training, RLHF | reading the library, then learning which answers people prefer |
| knowledge cutoff | the day the reading ended |
| fine-tuning | teaches how, not what |
| embedding | the place of a text on the map of meanings |
| chunk | a piece of a document |
| hybrid search | by words and by meaning |
| tool use | the model asks, your code does |
| MCP | standard plug between AI apps and tools |
| prompt injection | a text from outside gives orders |
| prompt caching | the same beginning is cheaper the second time |
| context | everything it can see right now |
## Working with it
- **Ask:** goal, context, limits, done when.
- **Plan** if a wrong start costs more than ten minutes.
- **Check:** give it something that says pass or fail.
- **Say it once:** instruction file, skill, hook, connection.
- **Clear** between jobs. After two failed corrections, start again.
- **Side by side:** as many as you can check.
- **Alone at night:** done, check, limits, stop, approval.
- **Safe:** never all three together: strangers’ text, private data, a way out.
## One-line answers
- **Why does it make things up?** It is built to write likely text.
- **RAG or fine-tuning?** Knowledge, or behaviour.
- **Big window or RAG?** A few documents, or an archive.
- **Agent or workflow?** Unknown steps, or known steps.
- **Wrong RAG answer?** First look at what the search found.
- **Cheaper?** Smaller model, shorter context, caching.
- **How do you test it?** Real cases, counted, with every change.
- **Rights?** In code, never in the prompt.
- **When not to use it?** One right answer that code can compute.
- **Who is responsible?** Whoever approves it.

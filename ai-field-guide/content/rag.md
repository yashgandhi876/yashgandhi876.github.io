= In a closed-book exam you answer from memory, and what you don’t remember, you guess. In an **open-book exam** you look up the right page first. **RAG** gives the model an open book.
RAG means **retrieval-augmented generation**: search first, then answer with what was found.
## Look at what the model gets
```lab A question about your own shop
note shipping: Parcels arrive in three days.
note returns: You can send things back within 30 days.
note opening: The shop is closed on Sunday.
ask when does my parcel arrive
ask do you sell shoes
```
There is no magic in it. The app searches, copies the best note into the prompt, and adds a rule: answer only from the notes. The model just reads. And when nothing fits, it can honestly say that it doesn’t know.
## The five steps
1. **Collect** the documents and clean them.
2. **Cut** them into pieces, called **chunks**.
3. **Compute** an embedding for each piece and store it.
4. When a question comes, **search** the best pieces.
5. **Answer** with these pieces in the prompt, and name the source.
Steps 1 to 3 happen before, and again when a document changes.
## How big should the pieces be?
@demo chunk
Too small, and the answer is cut in two. Too large, and the right sentence drowns among others. Many teams begin with some hundred tokens, let the pieces overlap a little, and cut at headings and paragraphs instead of in the middle of a sentence.
## When the answer is wrong
Look at the two halves separately. Nearly always it is the **search**.
| What you see | What is wrong | What to do |
|---|---|---|
| The right piece wasn’t found | search | other chunks, hybrid search, a reranker |
| It was found, but the answer is wrong | the prompt or the model | clearer rules, fewer pieces, a better model |
| The document itself is old | your data | delete or update it |
| Somebody sees what they shouldn’t | rights | search only in documents that this person may see |
! Check the rights **before** the search, in your own code. A sentence in the prompt such as “don’t show secret documents” is no protection.
```task r1 | “do you give a discount” gets the answer “I don’t know”. Write a note called `discount`: “Students pay ten percent less, that is our only discount.” Then ask again.
given: note shipping: Parcels arrive in three days.
state: both
sol:
note discount: Students pay ten percent less, that is our only discount.
ask do you give a discount
```
```task r2 | An old note is in the way: customers hear “five days”. Remove it, and ask again “when does my parcel arrive”.
given: note old: Delivery takes five days, parcels ship weekly. ; note shipping: Parcels arrive in three days.
state: both
hint: `drop old`
sol:
drop old
ask when does my parcel arrive
```
```task r3 | One note isn’t enough for this question. Ask “can I return a broken parcel” so that the two best notes go into the prompt.
given: note returns: You can send things back within 30 days. ; note damage: Damaged parcels are replaced for free. ; note menu: We have green tea and cake.
state: both
hint: `--top=2`
sol:
ask can I return a broken parcel --top=2
```
```quiz The bot gives a wrong answer about holidays. The right page is in the system. What do you look at first?
* Which pieces the search returned for this question | If the page wasn’t among them, the model had no chance.
- Whether a bigger model would help | It also needs the right page.
- The temperature | A calmer guess is still a guess.
```
~ “RAG searches the right pieces of my documents and puts them into the prompt, so the model answers from sources. If an answer is wrong, I first check if the right chunk was found. Rights are checked before the search.”
?* What is RAG, and why use it?
Search first, then let the model answer from what was found. The knowledge is current, it can name its source, it makes fewer things up, and you needn’t train a model.
?* Explain the steps of a RAG system.
Before: collect, cut into chunks, compute embeddings, store. For a question: embed it, search the nearest chunks, perhaps rerank, put them into the prompt, answer with the source.
?* How do you choose the chunk size?
By trying it with real questions. Too small loses the connection, too large brings noise and costs tokens. Start with some hundred tokens with a little overlap, and cut at paragraphs.
? Windows are huge now. Do we still need RAG?
For a few documents, no: put them in. For a whole archive, yes: it is cheaper, faster, always current, and you can respect each person’s rights.
? How do you measure a RAG system?
In two parts. Search: is the right chunk among the first five? Answer: does it follow from the chunks, and does it answer the question? With a fixed list of real questions.
? What do you do with tables and scanned pages?
Turn them into clean text first, with headings kept, or give the page to a model as a picture. Most bad answers begin with badly read documents.
?+ What is agentic RAG?
The model decides by itself whether to search, with which words, and whether to search again. It helps with questions that need several steps. It is slower and costs more.

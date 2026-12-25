= A child reads short words at one glance and cuts long ones into pieces: un-believ-able. A model does the same. The pieces are called **tokens**.
## Cut some text yourself
@demo tokenbox
The pieces were learned, too: the computer started with single letters and joined the pair that appears most often, again and again. This is called **byte pair encoding**. Common words become one token. Rare words become several.
```lab Same meaning, different price
tokens I would like a cup of tea
tokens मुझे एक कप चाय चाहिए
tokens strawberry
```
Our pieces were learned from only a little text, so even “tea” falls into two. And the text was English, so Hindi falls apart into single bytes. The large models are much better at this, but there, too, most languages need more tokens than English.
> In English, one token is about four letters, or three quarters of a word. 1,000 words are about 1,300 tokens. You pay for tokens, and limits are counted in tokens.
It also explains an odd mistake: a model that sees `[st][ra][w][ber][ry]` doesn’t see the letters. So counting the letter r is harder for it than writing a poem.
## The context window
The model sees only a limited number of tokens at once: the **context window**. Everything must fit in there: the instructions, your messages, the files, and its own answer.
Between two messages it remembers **nothing**. The app sends the whole conversation again each time. What no longer fits is gone.
```lab Its memory is short
window 25
say My name is Rhea and I like tea.
say Tell me about the weather in Jaipur please.
say What is my name?
desk
```
The real windows are far larger, from some hundred thousand up to a million tokens and more. But two things stay true: a full window costs more with each message, and the one important line is easier to miss in it.
```task k1 | Rhea’s name must still be on the desk at the end. Make the window just big enough: 37 tokens. Then look at the desk.
given: say My name is Rhea and I like tea. ; say Tell me about the weather in Jaipur please. ; say What is my name?
state: both
hint: `window 37`, then `desk`
sol:
window 37
desk
```
```task k2 | The conversation is long and has nothing to do with the next job. Empty the desk and say “Write a birthday card for Omar.”
given: window 30 ; say Fix the login bug. ; say It fails after ten minutes. ; say Now it works.
then: desk
sol:
clear
say Write a birthday card for Omar.
```
```quiz You told the assistant your name at the beginning. After two hours of chat it doesn’t know it any more. Why?
* The beginning no longer fits into the window | Or the app shortened the start to a summary, and your name got lost.
- It forgets on purpose, for data protection | It doesn’t decide that.
- It was switched off in between | It doesn’t remember between messages anyway. The app sends everything again.
```
~ “Models read tokens, which are pieces of words, about four letters each in English. The context window is how many tokens fit at once. The model itself keeps nothing between calls: the app sends the conversation again each time.”
?* What is a token?
A piece of text that the model reads and writes as one unit: a word, a part of a word or a sign. In English about four letters. Price and limits are counted in tokens.
?* What is the context window?
How many tokens the model can take into account at once: instructions, conversation, documents and its answer together. What doesn’t fit, it doesn’t know.
?* Does the model remember earlier conversations?
Not by itself. Each call starts from zero, and the app sends along what the model should know. A “memory” feature means that the app saves notes and puts them into the context again.
? Why not simply use the largest window for everything?
It costs more and takes longer, and important lines get lost in the middle. A few right pages are better than the whole archive.
? Why do models make mistakes when they count letters?
They see tokens, not letters. “strawberry” arrives as a few pieces. Ask it to spell the word first or to use a small program.
? How does byte pair encoding work?
Start with single characters. Find the pair that appears next to each other most often and join it. Repeat this many thousand times. The joined pieces are the vocabulary.
?+ Why are answers more expensive than questions?
The input can be read all at once. The answer is made token by token, and each one needs a pass through the whole network. So output tokens usually cost several times as much.

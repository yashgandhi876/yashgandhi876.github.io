= On a map, Mumbai and Pune are close, and Oslo is far away. Now imagine a map of **words**: tea stands beside coffee, refund beside return, and neither is near sofa. Such a map lets a computer compare meanings.
## Words as places
An **embedding** is the place of a text on that map, written as a list of numbers. Texts with a similar meaning have similar numbers.
@demo near
Our map has only eight directions, and we wrote it by hand, so that you can look at it. Real embedding models learn hundreds or thousands of directions by themselves, and no direction has a name.
```lab Neighbours
near refund
near coffee
```
How close two places are is measured by the angle between them. This is the **cosine similarity**: 1 means the same direction, 0 means nothing in common.
## Search by meaning
A normal search looks for the same **words**. That fails when people say it differently.
```lab Not one shared word
note shipping: Parcels arrive in three days.
note returns: You can send things back within 30 days.
note menu: We brew chai and coffee all day.
search how long does delivery take --by=words
search how long does delivery take
```
“Delivery” and “parcels arrive” share no word, but they are neighbours on the map.
| | Search by words | Search by meaning |
|---|---|---|
| Finds | exactly what you typed | also other words for the same thing |
| Strong with | names, numbers, error codes | questions in normal language |
| Weak with | other words for the same thing | exact codes such as `E-4711` |
> Good systems use both and mix the results. That is called **hybrid search**.
With millions of texts you can’t compare each one. A **vector database**, or a normal database with a vector index, finds the nearest places quickly. It takes a small risk of missing one.
```task e1 | A customer asks “my cup is broken”. Search the notes by words and then by meaning.
given: note damage: Tell us about damaged things in one week. ; note menu: We have green tea and cake.
state: both
hint: `--by=words`, then without it.
sol:
search my cup is broken --by=words
search my cup is broken
```
```task e2 | The note must be found by its words, too: the search `price of tea --by=words` finds nothing now. Write the note `prices` again, with the text “The price of tea is two euros.”
given: note prices: Each cup costs two euros.
state: then
then: search price of tea --by=words
sol:
note prices: The price of tea is two euros.
```
```quiz People search your shop for the part number “TX-200”. Which search do you need?
* Search by words, at least as well | A code has no neighbours in meaning. It must match exactly.
- Only search by meaning | It would find other parts that are “similar”.
- A larger language model | It doesn’t know your parts.
```
~ “An embedding turns a text into a vector, so that similar meanings are close together. I compare with cosine similarity. For search I combine it with keyword search, because codes and names need exact matches.”
?* What are embeddings?
Lists of numbers that stand for the meaning of a text, a picture or something else. Similar things get similar numbers. They are used for search, sorting, recommendations and finding duplicates.
?* What is cosine similarity?
A measure for the angle between two vectors. 1: same direction, 0: nothing in common. It ignores the length, so long and short texts can be compared.
?* What does a vector database do?
It stores embeddings and quickly finds the nearest ones to a question. Many normal databases can do it too, such as PostgreSQL with pgvector.
? What is hybrid search?
Keyword search and vector search together. The first finds exact codes and names, the second finds other words for the same thing. The two lists are merged.
? How does it find neighbours among millions so quickly?
With an approximate index, such as HNSW. It follows links from neighbour to neighbour and looks at only a few. It may miss one, but it is very much faster.
? What must you do if you change the embedding model?
Compute all embeddings again. Two models have two different maps, and the numbers can’t be compared.
?+ What is a reranker?
A second, more careful model. The fast search brings, say, 50 texts. The reranker reads each together with the question and puts the best five on top.

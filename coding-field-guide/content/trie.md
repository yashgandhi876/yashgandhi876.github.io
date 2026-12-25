= You type “ca” on your phone, and it offers “cat”, “car”, “cake”. It doesn’t search through the whole dictionary. It stands at a fork after c and a, and looks which ways go on from there. That is a trie, a tree of letters.

## How it stores words

Each step down is one letter. Words with the same beginning share the way. A mark says: here a word ends.

@demo trie

| | Trie | Hash set |
|---|---|---|
| is this word there? | O(length) | O(length) |
| all words that start with “ca” | walk to “ca”, collect | look at all words |
| memory | many small nodes | one entry per word |

> For exact words a hash set is easier. A trie is worth it for **beginnings**: autocomplete, spelling, phone numbers, IP routes.

~ “A trie finds a prefix in time that depends on the length of the prefix, not on how many words there are.”

```problem trie | Build a trie | medium
Write a class with three methods: insert a word, search for a complete word, and ask whether any word starts with a prefix. Only lower-case letters.
cls: Trie
op: Trie()
op: void insert(String word)
op: boolean search(String word)
op: boolean startsWith(String prefix)
test: Trie(); insert("apple"); search("apple"); search("app"); startsWith("app"); insert("app"); search("app") => [true, false, true, true]
test: Trie(); search("a"); startsWith("a") => [false, false]
test: Trie(); insert("car"); insert("care"); search("care"); search("car"); startsWith("cat"); startsWith("care") => [true, true, false, true]
hint: A node needs its children (letter → node) and a mark for “word ends here”.
hint: search and startsWith walk the same way. Only the last question is different.
after: Each operation costs O(length of the word).
java:
class Trie {
  private final Map<Character, Trie> next = new HashMap<>();
  private boolean end;
  Trie() {}
  void insert(String word) {
    Trie n = this;
    for (char c : word.toCharArray()) n = n.next.computeIfAbsent(c, k -> new Trie());
    n.end = true;
  }
  boolean search(String word) { Trie n = walk(word); return n != null && n.end; }
  boolean startsWith(String prefix) { return walk(prefix) != null; }
  private Trie walk(String s) {
    Trie n = this;
    for (char c : s.toCharArray()) {
      n = n.next.get(c);
      if (n == null) return null;
    }
    return n;
  }
}
js:
class Trie {
  constructor() { this.next = {}; this.end = false; }
  insert(word) {
    let n = this;
    for (const c of word) n = n.next[c] ||= new Trie();
    n.end = true;
  }
  search(word) { return !!this.walk(word)?.end; }
  startsWith(prefix) { return !!this.walk(prefix); }
  walk(s) {
    let n = this;
    for (const c of s) { n = n.next[c]; if (!n) return null; }
    return n;
  }
}
```

```problem wild | Search with a joker | medium
Like a trie, but in search a dot stands for any single letter: “.ad” finds “bad” and “mad”.
cls: WordBook
op: WordBook()
op: void add(String word)
op: boolean search(String pattern)
test: WordBook(); add("bad"); add("dad"); add("mad"); search("pad"); search("bad"); search(".ad"); search("b..") => [false, true, true, true]
test: WordBook(); add("a"); search("."); search("..") => [true, false]
test: WordBook(); add("abc"); search("a.d"); search("..c"); search("ab") => [false, true, false]
hint: For a letter there is one way. For a dot you have to try all children.
hint: Recursion: match(node, position). At the end of the pattern, ask for the mark.
after: Without dots O(length). With only dots it can visit all nodes in the worst case.
java:
class WordBook {
  private final WordBook[] next = new WordBook[26];
  private boolean end;
  WordBook() {}
  void add(String word) {
    WordBook n = this;
    for (char c : word.toCharArray()) {
      if (n.next[c - 'a'] == null) n.next[c - 'a'] = new WordBook();
      n = n.next[c - 'a'];
    }
    n.end = true;
  }
  boolean search(String pattern) { return match(this, pattern, 0); }
  private boolean match(WordBook n, String p, int i) {
    if (n == null) return false;
    if (i == p.length()) return n.end;
    if (p.charAt(i) != '.') return match(n.next[p.charAt(i) - 'a'], p, i + 1);
    for (WordBook child : n.next) if (match(child, p, i + 1)) return true;
    return false;
  }
}
js:
class WordBook {
  constructor() { this.root = { next: {}, end: false }; }
  add(word) {
    let n = this.root;
    for (const c of word) n = n.next[c] ||= { next: {}, end: false };
    n.end = true;
  }
  search(pattern) {
    const match = (n, i) => {
      if (!n) return false;
      if (i === pattern.length) return n.end;
      if (pattern[i] !== '.') return match(n.next[pattern[i]], i + 1);
      return Object.values(n.next).some(child => match(child, i + 1));
    };
    return match(this.root, 0);
  }
}
```

```problem prefix | The longest common beginning | easy
With which letters do all words begin? Return an empty text if there are none.
fn: String common(String[] words)
test: ["flower", "flow", "flight"] => "fl"
test: ["dog", "racecar", "car"] => ""
test: ["one"] => "one"
test: ["ab", "abc", "ab"] => "ab"
test: ["", "b"] => ""
hint: You don’t need a trie here. Take the first word and make it shorter until it fits.
hint: Or compare letter by letter in all words at the same time.
after: O(all letters). In a trie the answer would be the way down to the first fork.
java:
String common(String[] words) {
  String p = words[0];
  for (String w : words) {
    while (!w.startsWith(p)) p = p.substring(0, p.length() - 1);
  }
  return p;
}
js:
function common(words) {
  let p = words[0];
  for (const w of words) {
    while (!w.startsWith(p)) p = p.slice(0, -1);
  }
  return p;
}
```

```quiz When is a trie clearly better than a hash set?
- To check whether one exact word exists | Both need O(length). The set is easier.
* To find all words that start with some letters | Right. You walk to the fork and collect below.
- To save memory, always | Many nodes with maps can need more memory than the words.
```

?* What is a trie and where is it used?
A tree in which each step is one letter. Words with the same beginning share the path. It is used for autocomplete, spell checking, word games and IP routing, wherever beginnings matter.
?* What do insert and search cost?
O(L), with L as the length of the word. It doesn’t matter how many words are in it. Memory is at most one node for each letter of all words.
? Array of 26 or a map for the children?
The array is fast and simple, but wastes space if nodes have few children. A map only stores what is there and works for all characters.
?+ How would you build autocomplete with the best suggestions first?
I walk to the prefix. In each node I store the few best words below it, for example the top five by how often they are chosen. Then the answer is there at once, and only inserting gets more expensive.

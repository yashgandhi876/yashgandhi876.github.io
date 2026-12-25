= The browser turns HTML into a tree of objects called the **DOM**. JavaScript can read and change that tree, and listen for events.
## Find, change, create
```page Find, change, create
const list = document.querySelector('#menu');
const item = document.createElement('li');
item.textContent = 'Lemon tea';        // safe: always plain text
item.classList.add('new');
item.dataset.id = '7';                 // becomes data-id="7"
list.append(item);
document.querySelectorAll('.old').forEach(node => node.remove());
```
## Down and up again
When you click a button, the event travels **down** from the page to the button (**capturing**), and then back **up** (**bubbling**), like a bubble rising in a glass. Every element on the way can hear it.
@demo bubble
## Delegation
**Delegation** uses this: put one listener on the parent instead of one on every child. It also works for children you add later.
```page One listener for the whole list
list.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');   // what was really clicked
  if (!button) return;
  removeFromCart(button.dataset.id);
});
form.addEventListener('submit', event => {
  event.preventDefault();              // don't reload the page
  save(new FormData(form));
});
```
| | What it does |
|---|---|
| `event.target` | The element that was really clicked |
| `event.currentTarget` | The element whose listener is running now |
| `event.preventDefault()` | Stops the browser’s own action, such as following a link |
| `event.stopPropagation()` | Stops the event from travelling further |
## Loading a script
**How should you load a script?** A plain `<script>` stops the page from being read while it loads and runs. `async` downloads beside the page and runs as soon as it arrives, in any order. `defer` downloads beside the page and runs in order after the page has been read. `type="module"` acts like `defer`. Use `defer` or `module` by default.
```dom Try it: press the button
html: <ul id="menu"><li>Chai</li></ul><button id="add">Add a tea</button>
let n = 1;
document.querySelector('#add').addEventListener('click', () => {
  const item = document.createElement('li');
  item.textContent = `Tea number ${++n}`;
  document.querySelector('#menu').append(item);
  console.log('teas:', document.querySelectorAll('li').length);
});
```
## Practice
```quiz You add a listener to each button of a list. Then you add a new row. Does its button work?
* No, nobody listens to it | Right. One listener on the list would hear it.
- Yes, listeners are copied | Listeners belong to one element.
- Only after a reload | A reload runs the script again, but that isn’t a solution.
```
```task additem | Add what was typed | easy | dom
When the form is sent, add the text as a new `<li>` at the end of the list and empty the input. Ignore empty text. The page must not reload.
html: <form id="f"><input id="tea" aria-label="Tea"> <button>Add</button></form><ul id="list"><li>Chai</li></ul>
hint: Listen for submit on the form, not for click on the button. Then event.preventDefault(), createElement, textContent, append.
after: submit also works with the Enter key, and textContent makes HTML in the text harmless.
test: type('#tea', 'Green'); $('#f button').click(); check('the new item', all('#list li').map(n => n.textContent), ['Chai', 'Green']); check('the input is empty', $('#tea').value, '')
test: type('#tea', '   '); $('#f button').click(); check('empty text is ignored', all('#list li').length, 2); type('#tea', '<b>x</b>'); $('#f button').click(); check('HTML stays text', all('#list b').length, 0)
start:
const form = document.querySelector('#f');
const input = document.querySelector('#tea');
const list = document.querySelector('#list');

sol:
const form = document.querySelector('#f');
const input = document.querySelector('#tea');
const list = document.querySelector('#list');
form.addEventListener('submit', event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const item = document.createElement('li');
  item.textContent = text;
  list.append(item);
  input.value = '';
});
```
```task delegate | One listener for all | medium | dom
Clicking a `Delete` button removes its `<li>`. Clicking the name marks the `<li>` with the class `done`, or takes the class away again. Use one single listener on the list, so that it also works for items added later.
html: <ul id="list"><li><span>Chai</span> <button>Delete</button></li><li><span>Green tea</span> <button>Delete</button></li></ul>
hint: event.target is what was clicked. event.target.closest('li') is its row. matches('button') tells you which kind it was.
after: closest is safer than parentElement: it still works when somebody puts an icon inside the button.
test: $('li:nth-child(2) span').click(); check('marked', $('li:nth-child(2)').classList.contains('done'), true); $('li:nth-child(2) span').click(); check('and not marked', $('li:nth-child(2)').classList.contains('done'), false)
test: $('#list').insertAdjacentHTML('beforeend', '<li><span>New</span> <button>Delete</button></li>'); $('li:nth-child(3) button').click(); $('li:nth-child(1) button').click(); check('what is left', all('li span').map(n => n.textContent), ['Green tea'])
start:
const list = document.querySelector('#list');

sol:
const list = document.querySelector('#list');
list.addEventListener('click', event => {
  const row = event.target.closest('li');
  if (!row) return;
  if (event.target.closest('button')) row.remove();
  else row.classList.toggle('done');
});
```
?* What are event bubbling and capturing?
An event first travels down from the page to the element (capturing), then back up (bubbling). Listeners run while it bubbles, unless you add them with `{ capture: true }`.
?* What is event delegation?
One listener on a parent handles events for all its children, by looking at `event.target`. It needs less memory and also works for children added later.
? What is the difference between target and currentTarget?
`target` is the element where the event started. `currentTarget` is the element whose listener is running now. With delegation they are usually different.
? What is the difference between preventDefault and stopPropagation?
`preventDefault` stops the browser’s own action, such as sending a form. `stopPropagation` stops the event from reaching other elements. Neither does the other’s job.
? What is the difference between async and defer on a script?
Both download without blocking the page. `async` runs as soon as it arrives, in any order: good for independent scripts such as analytics. `defer` runs in order after the page has been read: good for your app.
? What is the difference between DOMContentLoaded and load?
`DOMContentLoaded` fires when the HTML has been read and deferred scripts have run. `load` fires later, when images and styles have arrived too.
? What is the difference between a reflow and a repaint?
A reflow works out sizes and positions again; a repaint only colours the pixels again. Reflow costs more. Don’t mix reading sizes and writing styles in a loop, and animate `transform` and `opacity`.

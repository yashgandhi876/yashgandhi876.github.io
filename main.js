// Small things every page shares. The moving sky and the plane are in flight/.

// Every link that leaves this page (apps, projects, profiles) opens in a new tab.
// (Already set in the HTML; this covers links added later. File downloads stay in place.)
document.querySelectorAll('a[href^="http"]:not([target])').forEach(a => {
  if (/\.(dmg|pdf|zip)$/i.test(a.pathname)) return;
  a.target = '_blank';
  a.rel = 'noopener';
});

// Whole years of experience, so far.
document.querySelectorAll('[data-exp-since]').forEach(el => {
  const years = Math.floor((Date.now() - new Date(el.dataset.expSince + 'T00:00:00')) / (365.25 * 86400000));
  if (years > 0) el.textContent = years;
});

// Job durations, counted the way LinkedIn does (both start and end months included).
document.querySelectorAll('[data-dur-from]').forEach(el => {
  const [fy, fm] = el.dataset.durFrom.split('-').map(Number);
  const now = new Date();
  const [ty, tm] = el.dataset.durTo ? el.dataset.durTo.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const total = (ty - fy) * 12 + (tm - fm) + 1;
  const y = Math.floor(total / 12), mo = total % 12;
  const parts = [];
  if (y) parts.push(`${y} year${y > 1 ? 's' : ''}`);
  if (mo) parts.push(`${mo} month${mo > 1 ? 's' : ''}`);
  if (parts.length) el.textContent = parts.join(' ');
});

// On a phone the menu scrolls sideways: bring the open page's name into view.
const current = document.querySelector('.stops [aria-current="page"]');
if (current) {
  const row = current.parentElement;
  row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
}

// Guides page: the topic buttons show one group of guides at a time.
const filter = document.querySelector('.filter');
if (filter) {
  const buttons = [...filter.querySelectorAll('button')];
  const cards = [...document.querySelectorAll('#guide-list > [data-topic]')];
  buttons.forEach(b => {
    const n = b.dataset.show === 'all' ? cards.length : cards.filter(c => c.dataset.topic === b.dataset.show).length;
    b.textContent += ` (${n})`;
    b.addEventListener('click', () => {
      buttons.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      cards.forEach(c => { c.hidden = b.dataset.show !== 'all' && c.dataset.topic !== b.dataset.show; });
    });
  });
  filter.hidden = false;
}

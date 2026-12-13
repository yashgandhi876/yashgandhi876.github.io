// Nav border on scroll, theme toggle, new-tab links, and a gentle reveal of cards.
const nav = document.querySelector('.nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Theme toggle: the inline script in <head> already set data-theme before paint.
const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
const applyTheme = (t, save) => {
  root.dataset.theme = t;
  const next = t === 'dark' ? 'light' : 'dark';
  if (toggle) {
    toggle.setAttribute('aria-label', `Switch to ${next} mode`);
    toggle.title = `Switch to ${next} mode`;
  }
  // Once the visitor chooses, the browser bar follows their choice, not the system.
  if (save) themeMetas.forEach(m => { m.removeAttribute('media'); m.content = t === 'dark' ? '#0e1014' : '#f7f7f4'; });
  if (save) { try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ } }
};
let savedTheme = null;
try { savedTheme = localStorage.getItem('theme'); } catch (e) { /* private mode */ }
applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', Boolean(savedTheme));
if (toggle) toggle.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
// Follow the system setting until the visitor picks a theme themselves.
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const onSystemTheme = e => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (err) { /* ignore */ }
  if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
};
if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemTheme);
else if (darkQuery.addListener) darkQuery.addListener(onSystemTheme); // Safari 13 and older

// Every link that leaves this page (apps, projects, profiles) opens in a new tab.
// (Already set in the HTML; this covers links added later. File downloads stay in place.)
document.querySelectorAll('a[href^="http"]:not([target])').forEach(a => {
  if (/\.(dmg|pdf|zip)$/i.test(a.pathname)) return;
  a.target = '_blank';
  a.rel = 'noopener';
});

// Years of experience, one decimal, rounded down (e.g. "5.1+ yrs").
const expEl = document.querySelector('[data-exp-since]');
if (expEl) {
  const start = new Date(expEl.dataset.expSince + 'T00:00:00');
  const years = Math.floor(((Date.now() - start) / (365.25 * 86400000)) * 10) / 10;
  if (years > 0) { expEl.dataset.count = years.toFixed(1); expEl.textContent = `${years.toFixed(1)}+`; }
}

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

// Count the headline numbers up from zero when they come into view.
const counters = document.querySelectorAll('[data-count]');
// Screen readers get the final value once; the animated number is hidden from them.
counters.forEach(el => {
  const d = +(el.dataset.decimals || 0);
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = (el.dataset.prefix || '') + (+el.dataset.count).toFixed(d) + (el.dataset.suffix || '');
  el.after(sr);
  el.setAttribute('aria-hidden', 'true');
});
const showFinal = el => {
  const d = +(el.dataset.decimals || 0);
  el.textContent = (el.dataset.prefix || '') + (+el.dataset.count).toFixed(d) + (el.dataset.suffix || '');
};
const countUp = el => {
  const target = +el.dataset.count, d = +(el.dataset.decimals || 0);
  const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
  const dur = 1400, t0 = performance.now();
  const step = now => {
    const p = Math.min((now - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + (target * eased).toFixed(d) + suf;
    if (p < 1) requestAnimationFrame(step); else showFinal(el);
  };
  requestAnimationFrame(step);
};
if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
  counters.forEach(showFinal);
} else {
  const cio = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
  }), { threshold: 0.6 });
  counters.forEach(el => cio.observe(el));
}

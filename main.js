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

// Live experience counter: years, months, days, then a ticking clock.
const expEl = document.querySelector('[data-exp-since]');
if (expEl) {
  const [sy, sm, sd] = expEl.dataset.expSince.split('-').map(Number);
  const clockEl = document.querySelector('[data-exp-clock]');
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const now = new Date();
    let y = now.getFullYear() - sy, mo = now.getMonth() + 1 - sm, d = now.getDate() - sd;
    if (d < 0) { mo -= 1; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (mo < 0) { y -= 1; mo += 12; }
    expEl.textContent = `${y}y ${mo}m ${d}d`;
    if (clockEl) clockEl.textContent = `${pad(now.getHours())}h ${pad(now.getMinutes())}m ${pad(now.getSeconds())}s `;
  };
  tick();
  setInterval(tick, 1000);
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

// Home page motion: the take-off in the first screen, and the flight path down the page.
// Everything is readable without it; people who ask for less motion get the path but no movement.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.querySelector('.sky');
  const route = document.querySelector('.route');
  const NS = 'http://www.w3.org/2000/svg';
  document.documentElement.classList.add('js');

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'path');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<defs><clipPath id="flown"><rect x="-50" y="0" width="0" height="0"/></clipPath></defs><path class="ahead"/><path class="flown" clip-path="url(#flown)"/><g class="mini"><g><path class="p-far" d="M390 20 205 212 306 262z"/><path class="p-wing" d="M390 20 8 128l134 56z"/><path class="p-fold" d="M390 20 142 184l24 102z"/><path class="p-under" d="M390 20 166 286l45-71z"/></g></g>';
  route.prepend(svg);
  const [ahead, flown] = svg.querySelectorAll(':scope > path');
  const clip = svg.querySelector('rect'), mini = svg.querySelector('.mini');
  let height = 0, length = 0;

  // Down one margin beside each section, across to the other margin in the gap below it.
  const draw = () => {
    const w = route.clientWidth, parts = [...route.querySelectorAll('.part')];
    height = route.clientHeight;
    const gutter = parts[0].offsetLeft, edge = Math.max(14, gutter - 46), gap = w < 700 ? 58 : 92;
    mini.firstElementChild.setAttribute('transform', `rotate(26) scale(${w < 700 ? .075 : .13}) translate(-215 -150)`);
    let d = `M${w * .72} 0`, y = 0, right = true;
    parts.forEach((p, i) => {
      const x = right ? w - edge : edge, top = p.offsetTop, end = top + p.offsetHeight;
      const from = i ? top - gap : 0, to = i ? top + gap : gap;
      d += ` C${i ? (right ? edge : w - edge) : w * .72} ${(from + to) / 2} ${x} ${(from + to) / 2} ${x} ${to}`;
      y = end - gap;
      d += ` L${x} ${y}`;
      right = !right;
    });
    const last = right ? edge : w - edge;
    d += ` C${last} ${height - 10} ${w / 2} ${height - gap} ${w / 2} ${height + (w < 700 ? 20 : 60)}`;
    ahead.setAttribute('d', d); flown.setAttribute('d', d);
    length = ahead.getTotalLength();
    clip.setAttribute('width', w + 100);
    move();
  };

  // The path only ever goes down, so a height on the page has one point on it.
  const at = y => {
    let lo = 0, hi = length;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (ahead.getPointAtLength(m).y < y) lo = m; else hi = m; }
    return lo;
  };
  const move = () => {
    if (!still.matches) {
      const room = sky.offsetHeight - innerHeight;
      sky.style.setProperty('--p', room > 40 ? Math.min(1, Math.max(0, scrollY / room)).toFixed(4) : 0);
    }
    const y = still.matches ? height : Math.min(height, Math.max(0, innerHeight * .6 - route.getBoundingClientRect().top));
    const l = at(y), a = ahead.getPointAtLength(Math.max(0, l - 6)), b = ahead.getPointAtLength(Math.min(length, l + 6));
    clip.setAttribute('height', y);
    mini.style.display = still.matches ? 'none' : '';
    mini.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI})`);
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; move(); }); }
  }, { passive: true });
  still.addEventListener('change', move);
  const watch = new ResizeObserver(draw);
  watch.observe(route);
}

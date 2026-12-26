// The sky behind the Apps, Guides and "not found" pages: the same sky as the home page, holding at one height and drifting.
// <body data-sky="5"> says which height. Without WebGL the page keeps its plain gradient.
import { makeSky, mixStop } from './sky.js?v=1';
const canvas = document.querySelector('#sky'), calm = matchMedia('(prefers-reduced-motion: reduce)'), s = mixStop(+document.body.dataset.sky);
let sky = null, quality = 1, slow = 0, last = 0, on = false;
try { sky = makeSky(canvas); } catch (e) { console.warn(e); }

const size = () => sky.size(innerWidth, canvas.clientHeight || innerHeight, 300000 * quality);
function frame(ms) {
  const T = calm.matches ? 2 : ms / 1000, gap = ms - last;
  if (calm.matches || gap > 32) {
    // On a slow device, use fewer pixels instead of dropping frames.
    if (gap > 60 && gap < 500) { if (++slow > 30 && quality > .25) { slow = 0; quality *= .6; size(); } } else slow = Math.max(0, slow - 1);
    last = ms; sky.draw(s, T, 0, 0, T * .012, Math.sin(T * .23) * .017);
  }
  on = !calm.matches && !document.hidden;
  if (on) requestAnimationFrame(frame);
}
const wake = () => { if (!on) { on = true; requestAnimationFrame(frame); } };
if (sky) {
  document.documentElement.classList.add('air');
  size(); wake();
  addEventListener('resize', () => { size(); wake(); });
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
}

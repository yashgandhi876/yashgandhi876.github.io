// Writes the Now page and the "What I'm exploring" part of the home page from now.json.
//
// To post an update: copy the first entry in now.json, put the copy on top, change its date and text, then run
//   node now/build.mjs
// The newest entry is shown in full and the older ones stay on the page under "Earlier". A list left empty is not shown.
// An item with "home": true also appears on the home page.
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
const entries = JSON.parse(read('./now.json')).sort((a, b) => b.date.localeCompare(a.date)), [now, ...earlier] = entries;
const LISTS = { building: 'Building', learning: 'Learning', exploring: 'Exploring', reading: 'Reading' };
const NEW_TAB = 'target="_blank" rel="noopener" aria-describedby="newtab-note"';
const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const time = d => `<time datetime="${d}">${day(d)}</time>`;
const text = t => t.replace(/href="(https?:[^"]+)"/g, `href="$1" ${NEW_TAB}`);
const item = (x, h) => `<${h}>${x.url ? `<a href="${x.url}" ${NEW_TAB}>${x.title}</a>` : x.title}</${h}><p>${text(x.text)}</p>`;
const lists = (e, h) => Object.entries(LISTS).filter(([k]) => e[k]?.length).map(([k, name]) =>
  `<section class="job"><h${h} class="when">${name}</h${h}><div>${e[k].map(x => item(x, `h${h + 1}`)).join('\n')}</div></section>`).join('\n');

const page = `<p class="q">Last updated ${time(now.date)}</p>
${lists(now, 2)}
${earlier.length ? `<section class="earlier"><h2>Earlier</h2>\n${earlier.map(e => `<details><summary>${time(e.date)}</summary>\n${lists(e, 3)}</details>`).join('\n')}\n</section>` : ''}`;
const home = `<p class="q">Updated ${time(now.date)}</p>
${Object.entries(LISTS).flatMap(([k, name]) => (now[k] ?? []).filter(x => x.home).map(x => `<div class="job"><p class="when">${name}</p><div>${item(x, 'h3')}</div></div>`)).join('\n')}`;

function put(file, html) {
  const old = read(file), parts = old.split(/(<!-- now:start[^>]*-->|<!-- now:end -->)/);
  if (parts.length !== 5) throw new Error(`${file}: expected one now:start and one now:end`);
  parts[2] = `\n${html.trim()}\n`; writeFileSync(at(file), parts.join(''));
}
put('./index.html', page);
put('../index.html', home);
writeFileSync(at('../sitemap.xml'), read('../sitemap.xml').replace(/(app\/now\/<\/loc><lastmod>)[^<]+/, `$1${now.date}`));
console.log(`Now page: ${day(now.date)}, ${earlier.length} earlier`);

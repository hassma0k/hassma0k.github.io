// Tags every App Store button on the static pages, so App Store Connect > Analytics > Campaigns shows which page
// brought each download, and writes the missing sitemaps. Safe to run again: it only rewrites its own tags.
//
//   node tools/store-tags.mjs                    this repo (every app folder that has no generator of its own for links)
//   node tools/store-tags.mjs ../fitt-site       another site folder
//
// Run it again after a generator (fv, wadi, baseera, ...) rebuilds its pages, before you commit.
// Apple shows campaigns only when the link also carries the provider token: put the number below once and run again.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// App Store Connect > any app > Analytics > Acquisition > Campaigns > Generate a campaign link: the number after "pt=".
export const PROVIDER_TOKEN = '129365781';

const HOST = 'https://hassma0k.github.io';
const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tools', 'metrado', 'sirat', 'app', 'assets']); // metrado tags its own links (metrado-site)
const NO_SCRIPT = new Set(['qalam']); // the kids' app pages get no extra script

/** Every .html file below dir. */
export function pages(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) pages(join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(join(dir, e.name));
  }
  return out;
}

/** 'cfo/learn/ar/zatca.html' in the user site -> 'site-learn-ar-zatca'. Apple allows 30 characters. */
export function campaign(path, dropFirst) {
  let parts = path.replace(/\\/g, '/').replace(/\.html$/, '').split('/');
  if (dropFirst) parts = parts.slice(1);
  if (parts.length > 1 && parts.at(-1) === 'index') parts.pop();
  const name = parts.join('-').replace(/[^a-zA-Z0-9-]+/g, '-').toLowerCase();
  return `site-${name === 'index' || !name ? 'home' : name}`.slice(0, 30).replace(/-+$/, '');
}

export function tag(html, ct, pt = PROVIDER_TOKEN) {
  return html.replace(/(href=")(https:\/\/apps\.apple\.com\/[^"]*?\/?id\d+)(\?[^"]*)?(")/g, (m, a, url, q = '', z) => {
    const p = new URLSearchParams(q.replace(/^\?/, '').replace(/&amp;/g, '&'));
    if (p.has('action')) return m;                                   // "write a review" links stay as they are
    if (p.has('ct') && !p.get('ct').startsWith('site-')) return m;   // somebody set this one by hand
    p.delete('pt'); p.delete('ct'); p.delete('mt');
    if (pt) p.set('pt', pt);
    p.set('ct', ct); p.set('mt', '8');
    return a + url + '?' + p.toString().replace(/&/g, '&amp;') + z;
  });
}

const addScript = (html) => (html.includes('/from.js') || !/href="https:\/\/apps\.apple\.com[^"]*ct=/.test(html) ? html
  : html.replace(/<\/body>/i, '<script src="/from.js" defer></script>\n</body>'));

const indexable = (h) => !/<meta[^>]+robots[^>]+noindex/i.test(h) && !/http-equiv="refresh"/i.test(h);
const canonical = (h) => (h.match(/<link rel="canonical" href="([^"]+)"/i) || [])[1];

function sitemap(dir, base) {
  const urls = pages(dir).map((f) => {
    const h = readFileSync(f, 'utf8');
    const own = base + relative(dir, f).replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '$1');
    if (!indexable(h) || /(^|\/)(404|verify|c|confirmed)\.html$/.test(own) || own.includes('/play/')) return null;
    const c = canonical(h);
    return c && c.replace(/index\.html$/, '') !== own ? null : own;   // a page that names another address as the real one
  }).filter(Boolean).sort();
  writeFileSync(join(dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  return urls.length;
}

function run(root) {
  const user = existsSync(join(root, 'metrado'));  // the user site holds one folder per app
  const seen = new Map(); let n = 0;
  for (const f of pages(root)) {
    const path = relative(root, f), top = path.split(/[\\/]/)[0];
    const old = readFileSync(f, 'utf8'), ct = campaign(path, user);
    let html = tag(old, ct);
    if (!NO_SCRIPT.has(top)) html = addScript(html);
    if (html === old) continue;
    const key = (user ? top : '') + ct;
    if (seen.has(key)) throw new Error(`two pages share the tag ${ct}: ${seen.get(key)} and ${path}`);
    seen.set(key, path); writeFileSync(f, html); n++;
  }
  console.log(`${n} pages changed`);
  if (user) {
    for (const d of ['baseera', 'cfo', 'chalets', 'financial-controller', 'h360', 'horizon', 'qalam']) console.log(`${d}/sitemap.xml: ${sitemap(join(root, d), `${HOST}/${d}/`)} pages`);
  } else if (!existsSync(join(root, 'sitemap.xml')) || !readFileSync(join(root, 'sitemap.xml'), 'utf8').includes('<url')) {
    const name = process.argv[3] || root.split(/[\\/]/).at(-1);
    console.log(`sitemap.xml: ${sitemap(root, `${HOST}/${name}/`)} pages`);
  }
  if (!PROVIDER_TOKEN) console.log('No PROVIDER_TOKEN yet: Apple will not show campaigns until it is filled in.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run(resolve(process.argv[2] || HERE));

// Post-build prerender: writes static HTML for every route into dist/ plus
// sitemap.xml. Runs after `vite build` (see package.json "build").
//
// Why: the app is client-rendered, so the raw HTML was an empty
// <div id="root"> with one site-wide title. Google has to queue a JS render
// to see anything, and most AI crawlers never run JS at all.
//
// How: Vite's SSR loader renders src/entry-prerender.tsx with React's
// server renderer (no headless browser, so it runs on the Cloudflare Pages
// build image). Each route's markup goes into a copy of dist/index.html
// with its own title, description, canonical and og:/twitter: tags.
//
// Client side, main.tsx uses createRoot (not hydrateRoot) and replaces the
// snapshot on boot. The snapshot is visible from first paint, so a slow or
// failed bundle still shows the page; Home renders it in the intro's
// pending state so the intro can still play over it, and a <noscript>
// style in index.html shows the end states when JS is off.
//
// Why not hydrateRoot: several components set their first state from
// window (viewport and motion queries, scroll position, stored view
// choices), the snapshot's videos are rewritten below, and the 404 and
// filtered (?d=) URLs are served a snapshot of another page. Hydrating
// would mean making all of those server-stable first; see
// docs/reviews/2026-12-16-site-review.md, section 2.1.
//
// Output paths: /projects -> dist/projects.html, /project/x ->
// dist/project/x.html. Cloudflare Pages serves those at the extensionless
// URL, and static files win over the /* SPA fallback in _redirects.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const SITE = 'https://noahhh.com';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const escapeAttr = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replace one tag's attribute value, failing loudly if index.html drifted. */
function setMeta(html, selector, value) {
  const re = new RegExp(`(<meta ${selector} content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`prerender: index.html is missing <meta ${selector}>`);
  return html.replace(re, `$1${escapeAttr(value)}$2`);
}

/**
 * <link> tags for a route's lazy chunk: the chunk, its non-entry imports and their CSS, from Vite's build
 * manifest. Without them the browser only finds the route's code after the main bundle has run.
 */
function routePreloads(manifest, module) {
  if (!module) return '';
  if (!manifest[module]) throw new Error(`prerender: ${module} is not a chunk in the build manifest`);
  const js = new Set();
  const css = new Set();
  const walk = (key) => {
    const chunk = manifest[key];
    if (!chunk || chunk.isEntry || js.has(chunk.file)) return;
    js.add(chunk.file);
    chunk.css?.forEach((f) => css.add(f));
    chunk.imports?.forEach(walk);
  };
  walk(module);
  return (
    [...css].map((f) => `    <link rel="stylesheet" crossorigin href="/${f}">\n`).join('') +
    [...js].map((f) => `    <link rel="modulepreload" crossorigin href="/${f}">\n`).join('')
  );
}

function page(template, route, body, preloads) {
  const url = SITE + route.path;
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeText(route.title)}</title>`);
  html = setMeta(html, 'name="description"', route.description);
  html = setMeta(html, 'property="og:title"', route.title);
  html = setMeta(html, 'property="og:description"', route.description);
  html = setMeta(html, 'property="og:url"', url);
  html = setMeta(html, 'name="twitter:title"', route.title);
  html = setMeta(html, 'name="twitter:description"', route.description);
  html = html.replace(
    '</head>',
    preloads + `  <link rel="canonical" href="${url}" />\n  </head>`,
  );
  // React 19 hoists each page's <title>/<meta>/<link> into the stream;
  // the head above already carries them, so drop the inline copies.
  // The snapshot is replaced on boot, so its videos must not start
  // downloading: drop autoplay and skip metadata fetches (posters show).
  const markup = body
    .replace(/<title>[^<]*<\/title>/g, '')
    .replace(/<video([^>]*)>/g, (_, attrs) =>
      `<video${attrs.replace(/\sautoPlay=""/i, '').replace(/\spreload="[^"]*"/i, '')} preload="none">`,
    );
  const rootTag = '<div id="root"></div>';
  if (!html.includes(rootTag)) throw new Error('prerender: index.html is missing <div id="root"></div>');
  return html.replace(rootTag, `<div id="root" data-prerendered>${markup}</div>`);
}

function outFile(path) {
  if (path === '/') return join(dist, 'index.html');
  return join(dist, `${path.slice(1)}.html`);
}

const vite = await createServer({
  root,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});

try {
  const { routes, render } = await vite.ssrLoadModule('/src/entry-prerender.tsx');
  const template = await readFile(join(dist, 'index.html'), 'utf8');
  const manifestFile = join(dist, '.vite', 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
  const all = routes();

  for (const route of all) {
    const body = await render(route.path);
    if (!body.includes('<main')) throw new Error(`prerender: ${route.path} rendered no <main>`);
    const file = outFile(route.path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, page(template, route, body, routePreloads(manifest, route.module)));
    console.log(`prerender  ${route.path}  ->  ${file.slice(root.length + 1)}`);
  }

  const today = new Date().toISOString().slice(0, 10);
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    all.map((r) => `  <url><loc>${SITE}${r.path}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n';
  await writeFile(join(dist, 'sitemap.xml'), sitemap);
  // Build-only: don't publish the manifest with the site.
  await rm(join(dist, '.vite'), { recursive: true, force: true });
  console.log(`prerender  sitemap.xml  (${all.length} urls)`);
} finally {
  await vite.close();
}

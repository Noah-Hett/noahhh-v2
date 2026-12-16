import { expect, test } from '@playwright/test';

// The preview must serve each route's own prerendered file (not the SPA fallback), or every other e2e
// test here would be testing the wrong HTML.
test('each route is served its own prerendered snapshot', async ({ request }) => {
  for (const [path, title] of [
    ['/', 'Noah Hett'],
    ['/projects', 'All work — Noah Hett'],
    ['/project/gizmophone', 'GIZMOPHONE — Noah Hett'],
  ]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain(`<title>${title}</title>`);
    expect(html, path).toContain('<main');
  }
});

// Lazy routes' code and CSS are discovered from the HTML, in parallel with the main bundle, instead of only
// after it has run (main.tsx then awaits them before the first render).
for (const [path, chunk] of [
  ['/projects', 'Projects'],
  ['/project/gizmophone', 'ProjectPage'],
]) {
  test(`${path} HTML preloads its route chunk and CSS`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(new RegExp(`<link rel="modulepreload" crossorigin href="/assets/${chunk}-[\\w-]+\\.js"`));
    expect(html).toMatch(new RegExp(`<link rel="stylesheet" crossorigin href="/assets/${chunk}-[\\w-]+\\.css"`));
  });
}

test('home HTML preloads no lazy route chunk', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).not.toMatch(/modulepreload[^>]*\/assets\/(Projects|ProjectPage|NotFound)-/);
});

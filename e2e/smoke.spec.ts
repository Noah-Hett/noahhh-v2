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

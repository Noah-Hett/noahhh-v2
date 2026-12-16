import { expect, test } from '@playwright/test';

// A first visit straight to a lazy route used to mount the Suspense fallback ("Loading…") while the route's
// chunk downloaded after the main bundle, then swap the page in and push the footer down. Watched from
// before any page script runs: a MutationObserver for the fallback text, and (Chromium only: WebKit has no
// Layout Instability API) layout-shift entries whose sources sit in the footer.
declare global {
  interface Window {
    __sawLoading: boolean;
    __footerShift: number;
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__sawLoading = false;
    window.__footerShift = 0;
    new MutationObserver(() => {
      if (document.body?.innerText.includes('Loading…')) window.__sawLoading = true;
    }).observe(document, { subtree: true, childList: true, characterData: true });
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; sources?: { node?: Node }[] })[]) {
          if (e.sources?.some((s) => s.node instanceof Element && s.node.closest('footer'))) {
            window.__footerShift += e.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      // No Layout Instability API (WebKit): the Loading… check still runs.
    }
  });
});

for (const path of ['/projects', '/project/gizmophone', '/no-such-page']) {
  test(`cold load of ${path} shows no Loading… fallback and no footer shift`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'load' });
    await page.locator('main').first().waitFor();
    // Let late chunks land and the page settle.
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__sawLoading)).toBe(false);
    expect(await page.evaluate(() => window.__footerShift)).toBeLessThan(0.001);
  });
}

import { expect, test, type Locator, type Page } from '@playwright/test';

// What a visitor sees before (or without) the app's JS. The prerendered snapshot used to be
// visibility:hidden until the main bundle ran, so a slow or failed bundle meant a blank page.

// True when the element is actually on screen: not hidden or fully transparent, and not slid out of an
// overflow mask (the reveals park text at translateY(120%) inside an overflow:hidden line).
async function painted(locator: Locator): Promise<boolean> {
  return locator.first().evaluate((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false;
      if (n !== el && /hidden|clip/.test(cs.overflow)) {
        const box = n.getBoundingClientRect();
        const overlap =
          Math.min(rect.bottom, box.bottom) - Math.max(rect.top, box.top) > 1 &&
          Math.min(rect.right, box.right) - Math.max(rect.left, box.left) > 1;
        if (!overlap) return false;
      }
    }
    return true;
  });
}

async function expectPainted(page: Page, selectors: string[]) {
  for (const s of selectors) expect(await painted(page.locator(s)), s).toBe(true);
}

test.describe('JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`home shows its header, hero copy and WORK titles at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expectPainted(page, ['header a[href="/"]', '.hero-lead-words .wmask-inner', '.rv-london .rv-inner', '.hero-photo']);
      await page.locator('.work h2').scrollIntoViewIfNeeded();
      await expectPainted(page, ['.work h2', '.fc-copy h3 .rv-inner']);
    });
  }

  test('All work shows its controls and project tiles', async ({ page }) => {
    // Tile captions are hover reveals by design, so the tiles themselves are checked.
    await page.goto('/projects');
    await expectPainted(page, ['header a[href="/"]', '.pw-controls', '.pw-figure']);
  });
});

// With JS on, the snapshot paints straight away instead of waiting for the bundle. The main bundle is held
// so only the prerendered HTML and CSS are on the page.
test.describe('before the main bundle runs', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/\/assets\/index-[\w-]+\.js$/, () => {});
  });

  test('All work shows its tiles', async ({ page }) => {
    await page.goto('/projects', { waitUntil: 'commit' });
    await page.locator('main.pw').waitFor({ state: 'attached' });
    await expectPainted(page, ['header a[href="/"]', '.pw-controls', '.pw-figure']);
  });

  // With motion on, Home's snapshot is the intro's first (empty) frame by design; with reduced motion the
  // CSS end states apply, so the content is there before any JS.
  test('home shows its hero copy under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'commit' });
    await page.locator('main.home').waitFor({ state: 'attached' });
    await expectPainted(page, ['header a[href="/"]', '.hero-lead-words .wmask-inner', '.rv-london .rv-inner', '.hero-photo']);
  });
});

test('the hero intro plays exactly once per document (mobile)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __introStates: string[] }).__introStates = seen;
    new MutationObserver(() => {
      const main = document.querySelector('main.home');
      const state = main?.classList.contains('intro-in') ? 'in' : main?.classList.contains('intro-pending') ? 'pending' : null;
      if (state && seen[seen.length - 1] !== state) seen.push(state);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.goto('/');
  await expect(page.locator('main.home.intro-in')).toBeAttached();
  // Away and back client-side: the transition mask does the work, the intro doesn't replay.
  await page.locator('header a[href="/projects"]').first().click();
  await expect(page.locator('main.pw')).toBeAttached();
  await page.goBack();
  await expect(page.locator('main.home')).toBeAttached();
  await page.waitForTimeout(500);
  const states = await page.evaluate(() => (window as unknown as { __introStates: string[] }).__introStates);
  expect(states).toEqual(['pending', 'in']);
});

test('no console errors while booting', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  for (const path of ['/', '/projects', '/project/gizmophone']) {
    await page.goto(path);
    await page.locator('main').first().waitFor();
    await page.waitForTimeout(500);
  }
  expect(errors).toEqual([]);
});

// The intro waits for the body face and portrait, capped so a slow network can't hold the page. The cap was
// 1200 ms; it's now 300 ms, so a stalled portrait costs at most ~0.3 s of empty hero.
test('a stalled portrait holds the intro for at most ~300 ms', async ({ page }) => {
  await page.route(/\/portrait\//, async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue();
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __mounted?: number; __introIn?: number };
    let snapshot: Element | null = null;
    new MutationObserver(() => {
      const main = document.querySelector('main.home');
      // The client render replaces the snapshot's <main>; time from that mount.
      if (main && !snapshot) snapshot = main;
      if (main && main !== snapshot && !w.__mounted) w.__mounted = performance.now();
      if (main?.classList.contains('intro-in') && !w.__introIn) w.__introIn = performance.now();
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('main.home.intro-in')).toBeAttached({ timeout: 5000 });
  const wait = await page.evaluate(() => {
    const w = window as unknown as { __mounted: number; __introIn: number };
    return w.__introIn - w.__mounted;
  });
  expect(wait).toBeLessThan(600);
});

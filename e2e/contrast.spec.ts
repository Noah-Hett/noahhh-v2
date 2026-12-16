import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// axe-core colour-contrast on the real pages, both colour schemes. Scope: the site palette (tokens.css).
// Per-Project palettes (featured cards, All work captions, and Project pages, where the whole page takes the
// Project's colours) are a design choice per Project and are excluded here; see the PR for the ones that fail. Reduced motion settles every reveal and
// marquee at its end state, so axe measures the colours a reader actually ends up with, not mid-fade.
test.use({ reducedMotion: 'reduce' });

async function scrollThrough(page: Page) {
  // In-view reveals (.rv → .in) only fire once scrolled to; walk the page so all copy is present.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}

for (const scheme of ['light', 'dark'] as const) {
  for (const path of ['/', '/projects', '/no-such-page']) {
    test(`${path} text contrast meets AA (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(path);
      await page.locator('main').first().waitFor();
      await scrollThrough(page);
      const { violations } = await new AxeBuilder({ page })
        .withRules(['color-contrast'])
        .exclude('.fc-themed')
        .exclude('.pw-cap')
        .analyze();
      const nodes = violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')}: ${n.any[0]?.message}`));
      expect(nodes).toEqual([]);
    });
  }
}

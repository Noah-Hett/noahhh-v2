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
        // The 404 numerals are decoration (aria-hidden; the h1 states the error), exempt under 1.4.3.
        .exclude('.nf-code')
        .analyze();
      const nodes = violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')}: ${n.any[0]?.message}`));
      expect(nodes).toEqual([]);
    });
  }
}

// axe reports the skills strip as "incomplete" (it sits under a gradient mask), so measure it directly: the
// span's text colour with its own opacity, composited over the page colour behind the Experience section.
for (const scheme of ['light', 'dark'] as const) {
  test(`skills strip contrast meets AA (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/');
    const ratio = await page.locator('.xd-skills-track > span').first().evaluate((el) => {
      // Computed colours come back as rgb()/rgba() or color(srgb r g b / a) depending on the engine.
      const parse = (c: string): number[] => {
        const srgb = c.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
        if (srgb) return [...srgb.slice(1, 4).map((v) => Number(v) * 255), Number(srgb[4] ?? 1)];
        const [r, g, b, a = 1] = (c.match(/[\d.]+/g) ?? []).map(Number);
        return [r, g, b, a];
      };
      const lum = (rgb: number[]) => {
        const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
      };
      const probe = document.createElement('div');
      probe.style.color = 'var(--surface-page)';
      document.body.append(probe);
      const bg = parse(getComputedStyle(probe).color);
      probe.remove();
      const [r, g, b, a] = parse(getComputedStyle(el).color);
      const alpha = a * Number(getComputedStyle(el).opacity);
      const fg = [r, g, b].map((v, i) => v * alpha + bg[i] * (1 - alpha));
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
}

import { expect, test, type Page } from '@playwright/test';

// Home registers each Project's display face only once its section nears the viewport. Coming back from a
// Project page restores the scroll position below those sections, and the observers used to wait for them
// to come into view from below, which they never do, so titles fell back to system fonts.
const projectFaces = (page: Page) =>
  page.evaluate(() =>
    [...document.fonts]
      .filter((f) => !f.family.includes('Instrument') && f.status !== 'error')
      .map((f) => f.family.replace(/"/g, ''))
      .sort(),
  );

test('project faces are registered after Back from a Project page', async ({ page }) => {
  await page.goto('/');
  // Scroll down to the Fields photos as a visitor would, letting each section near.
  const photo = page.locator('a[href="/project/panelcal"]').last();
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight * 0.6; y += 300) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
  });
  await photo.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  const before = await projectFaces(page);
  expect(before.length).toBe(8);

  // Keyboard activation: photo links ignore a mouse click that lands before the cursor label opens.
  await photo.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/project/panelcal');
  await expect(page.locator('h1.project-title')).toBeAttached();
  await page.waitForTimeout(1200);
  await page.goBack();
  await expect(page.locator('main.home')).toBeAttached();
  await page.waitForTimeout(1500);
  // Back restored the visitor below the sections, without scrolling through them again.
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await expect.poll(() => projectFaces(page), { timeout: 5000 }).toEqual(before);
});

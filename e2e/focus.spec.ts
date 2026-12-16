import { expect, test, type Locator } from '@playwright/test';

// Keyboard focus must be visible on its own (WCAG 2.4.7), and strong enough to spot (2.4.13 asks for a
// 2px-thick indicator). Both checks press Tab for real, so :focus-visible matches as it would for a user.

// Thickness of the line under a field: its bottom border plus any un-blurred box-shadow drawn below it.
async function underline(field: Locator): Promise<number> {
  return field.evaluate((el) => {
    const cs = getComputedStyle(el);
    const border = cs.borderBottomStyle === 'none' ? 0 : parseFloat(cs.borderBottomWidth);
    const shadow = cs.boxShadow === 'none' ? 0 : Math.max(0, ...[...cs.boxShadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px 0px/g)].map((m) => Number(m[2])));
    return border + shadow;
  });
}

test('contact fields show a 2px focus line', async ({ page }) => {
  await page.goto('/');
  const name = page.locator('#contact-name');
  await name.scrollIntoViewIfNeeded();
  const rest = await underline(name);
  // Focus the field before it, then Tab in, so focus arrives from the keyboard.
  await page.locator('#contact-name').evaluate((el) => {
    const prev = document.createElement('button');
    prev.id = 'focus-start';
    el.closest('form')?.prepend(prev);
  });
  await page.locator('#focus-start').focus();
  await page.keyboard.press('Tab');
  await expect(name).toBeFocused();
  const focused = await underline(name);
  expect(focused).toBeGreaterThanOrEqual(2);
  expect(focused).toBeGreaterThan(rest);
});

test.describe('mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('links keep a visible focus indicator after the menu settles', async ({ page, browserName }) => {
    await page.goto('/projects');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const links = page.locator('#mobile-menu a');
    await expect(links.first()).toBeVisible();
    // Let the open animation and any label roll finish.
    await page.waitForTimeout(1500);
    // Safari (and WebKit) only Tab to links with Option held, unless the user changed the setting.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const focusedLink = page.locator('#mobile-menu a:focus');
    await expect(focusedLink).toHaveCount(1);
    await page.waitForTimeout(800);
    const indicator = await focusedLink.evaluate((el) => {
      const cs = getComputedStyle(el);
      const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
      const underline = cs.textDecorationLine.includes('underline') && parseFloat(cs.textDecorationThickness) >= 2;
      return outline || underline;
    });
    expect(indicator).toBe(true);
  });
});

// The skills strip moves for longer than 5 s, so it must be pausable (WCAG 2.2.2). It pauses on hover and
// focus; it must also be reachable by keyboard, and a tap must pause it on touch screens.
async function tickerState(page: import('@playwright/test').Page) {
  return page.locator('.xd-skills-track').evaluate((el) => getComputedStyle(el).animationPlayState);
}

test('the skills strip pauses when reached by keyboard', async ({ page, browserName }) => {
  await page.goto('/');
  const cv = page.locator('.exp-docs a').first();
  await cv.scrollIntoViewIfNeeded();
  await cv.focus();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
  await expect(page.locator('.xd-skills')).toBeFocused();
  expect(await tickerState(page)).toBe('paused');
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('a tap pauses the skills strip', async ({ page }) => {
    await page.goto('/');
    const strip = page.locator('.xd-skills');
    await strip.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    expect(await tickerState(page)).toBe('running');
    await strip.tap();
    expect(await tickerState(page)).toBe('paused');
  });
});

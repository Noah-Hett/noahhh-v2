import { expect, test } from '@playwright/test';

const HERO_LEAD =
  'Noah Hett is a design engineer, with a love for user-centred design projects, and a slight obsession with visual communication';

// The hero's visible words are split into aria-hidden masks for the intro, so the sentence has to reach the
// accessibility tree some other way. Checked on the tree itself (aria snapshot), not the DOM text, which
// would include the hidden words.
test('hero sentence is exposed to assistive tech', async ({ page }) => {
  await page.goto('/');
  const tree = await page.locator('.hero').ariaSnapshot();
  expect(tree).toContain(HERO_LEAD);
});

// One h1 per route, naming the page the visitor sees, so heading navigation and focus-after-navigation
// land on the page's own title first.
const H1: [string, string | RegExp][] = [
  ['/', 'Noah Hett'],
  ['/projects', 'All work'],
  ['/project/gizmophone', /gizmophone/i],
  ['/no-such-page', 'This page doesn’t exist.'],
];

for (const [path, name] of H1) {
  test(`${path} has exactly one h1, naming the page`, async ({ page }) => {
    await page.goto(path);
    await page.locator('main').first().waitFor();
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveAccessibleName(name);
  });
}

// Collaborators show as initials; assistive tech should hear the person's name, not "D M".
test('collaborator links are named by the person, not their initials', async ({ page }) => {
  await page.goto('/project/gizmophone');
  const link = page.locator('.project-collabs a').first();
  await expect(link).toHaveAccessibleName(/^Dermot Mooney \(opens in new tab\)/);
});

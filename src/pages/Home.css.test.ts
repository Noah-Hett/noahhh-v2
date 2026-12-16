// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A desktop test browser can't tell 100svh from 100vh (no collapsing toolbar), so this reads the source.
// iOS Safari sizes 100vh to the toolbar-hidden viewport, which puts the bottom of a full-height hero under
// the toolbar on first load; 100svh is the toolbar-shown height. 100vh stays first as the fallback for
// browsers without small-viewport units (iOS < 15.4).
const css = readFileSync(new URL('./Home.css', import.meta.url), 'utf8');
const heroBlocks = [...css.matchAll(/(?:^|\n)\s*\.hero\s*\{([^}]*)\}/g)].map((m) => m[1]).filter((b) => b.includes('min-height'));

describe('hero height', () => {
  it('has full-height hero rules to check', () => {
    expect(heroBlocks.length).toBeGreaterThan(0);
  });

  it.each(heroBlocks.map((b, i) => [i, b]))('rule %i uses 100svh after a 100vh fallback', (_i, block) => {
    expect(block).toMatch(/min-height:\s*100vh;\s*(?:\/\*[^*]*\*\/\s*)?min-height:\s*100svh;/);
  });
});

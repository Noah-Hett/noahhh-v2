// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { contrast, hex, over, type RGB } from '../test/contrast.ts';

// Read from disk: Vitest stubs CSS imports (css: false), raw ones included.
const tokensCss = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

// Resolves the custom properties of one mode from tokens.css: the :root block, plus the dark-mode block on
// top when asked. Only the forms tokens.css uses for text are understood (hex, var(), and color-mix with
// transparent), so a token rewritten in another form fails loudly here instead of passing silently.
function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

function blockAfter(marker: RegExp): string {
  const start = tokensCss.search(marker);
  if (start < 0) throw new Error(`tokens.css: no block for ${marker}`);
  const open = tokensCss.indexOf('{', tokensCss.indexOf(':root', start));
  let depth = 0;
  for (let i = open; i < tokensCss.length; i += 1) {
    if (tokensCss[i] === '{') depth += 1;
    if (tokensCss[i] === '}' && --depth === 0) return tokensCss.slice(open + 1, i);
  }
  throw new Error('tokens.css: unbalanced braces');
}

function mode(dark: boolean) {
  const vars = declarations(blockAfter(/^:root\s*\{/m));
  if (dark) Object.assign(vars, declarations(blockAfter(/@media \(prefers-color-scheme: dark\)/)));

  // Text colour as [rgb, alpha] before compositing.
  const resolve = (value: string): { rgb: RGB; alpha: number } => {
    const v = value.trim();
    const ref = v.match(/^var\((--[\w-]+)\)$/);
    if (ref) return resolve(vars[ref[1]]);
    if (v.startsWith('#')) return { rgb: hex(v), alpha: 1 };
    const mix = v.match(/^color-mix\(in srgb, (.+) (\d+(?:\.\d+)?)%, transparent\)$/);
    if (mix) {
      const inner = resolve(mix[1]);
      return { rgb: inner.rgb, alpha: inner.alpha * (Number(mix[2]) / 100) };
    }
    throw new Error(`tokens.css: can't resolve "${v}"`);
  };
  const solid = (name: string) => resolve(vars[name]).rgb;
  const onto = (text: string, bg: string) => {
    const t = resolve(vars[text]);
    return contrast(over(t.rgb, t.alpha, solid(bg)), solid(bg));
  };
  return { onto };
}

// WCAG 2.2 AA, 1.4.3: 4.5:1 for normal-size text, 3:1 for large text (24px+, or 18.66px+ bold).
const AA_SMALL = 4.5;
const AA_LARGE = 3;

describe.each([
  ['light', false],
  ['dark', true],
])('%s mode', (_name, dark) => {
  const { onto } = mode(dark);

  // Small muted labels (form, filters, list details, LONDON, the skills strip) sit on both surfaces.
  it.each(['--surface-page', '--surface-wash'])('small muted text meets AA on %s', (bg) => {
    expect(onto('--text-muted-small', bg)).toBeGreaterThanOrEqual(AA_SMALL);
  });

  // Display-size muted type (the WORK and section titles) sits on the wash. The 404 numerals are
  // decorative (aria-hidden, the h1 says it), so they're exempt.
  it('display muted text meets AA for large text on --surface-wash', () => {
    expect(onto('--text-muted', '--surface-wash')).toBeGreaterThanOrEqual(AA_LARGE);
  });

  it.each(['--surface-page', '--surface-wash'])('primary text meets AA on %s', (bg) => {
    expect(onto('--text-primary', bg)).toBeGreaterThanOrEqual(AA_SMALL);
  });
});

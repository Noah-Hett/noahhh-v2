// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The site's expo-out curve is named once in tokens.css (--ease-out-expo) so a tweak to it can't drift
// between components. Comments may still quote it.
const SRC = join(process.cwd(), 'src');
const cssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? cssFiles(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : [],
  );
const EXPO = /cubic-bezier\(\s*0\.16,\s*1,\s*0\.3,\s*1\s*\)/;

describe('ease tokens', () => {
  it('defines --ease-out-expo in tokens.css', () => {
    expect(readFileSync(join(SRC, 'styles/tokens.css'), 'utf8')).toMatch(new RegExp(`--ease-out-expo:\\s*${EXPO.source}`));
  });

  it.each(cssFiles(SRC).filter((f) => !f.endsWith('tokens.css')).map((f) => [f.slice(SRC.length + 1), f]))(
    '%s uses the token, not the literal curve',
    (_name, file) => {
      const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(code).not.toMatch(EXPO);
    },
  );
});

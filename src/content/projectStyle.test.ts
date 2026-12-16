// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { paletteVars, titleStyle } from './projectStyle.ts';

describe('projectStyle', () => {
  it('titleStyle sets the Project face with its fallback and resets the body font features', () => {
    expect(titleStyle({ font: { family: 'DM Sans', letterSpacing: '-0.05em' } })).toEqual({
      fontFamily: '"DM Sans", system-ui, sans-serif',
      fontFeatureSettings: 'normal',
      fontStretch: 'normal',
      letterSpacing: '-0.05em',
    });
    expect(titleStyle({ font: { family: 'Junicode', fallback: 'Georgia, serif' } }).fontFamily).toBe(
      '"Junicode", Georgia, serif',
    );
  });

  it('paletteVars maps a Project palette to the --pl / --pd pair', () => {
    expect(paletteVars({ light: '#fff', dark: '#000' })).toEqual({ '--pl': '#fff', '--pd': '#000' });
  });
});

import type { CSSProperties } from 'react';
import type { VarStyle } from '../components/blocks/cssVars.ts';
import type { Project } from './projects.ts';

// Shared inline styles for anything drawn in a Project's own identity (cards, tiles, rows, cursor labels).
// One copy, so a change to how titles or palettes render lands everywhere at once.

/** A Project title in its display face. Resets the feature/stretch settings so the face renders as
    designed, not with the body's Instrument Sans stylistic sets (see .project-title). */
export function titleStyle(p: { font: Pick<Project['font'], 'family' | 'fallback' | 'letterSpacing'> }): CSSProperties {
  return {
    fontFamily: `"${p.font.family}", ${p.font.fallback ?? 'system-ui, sans-serif'}`,
    fontFeatureSettings: 'normal',
    fontStretch: 'normal',
    letterSpacing: p.font.letterSpacing,
  };
}

/** A Project palette as the --pl / --pd custom-property pair the palette flip rules read. */
export function paletteVars(colors: Project['colors']): VarStyle {
  return { '--pl': colors.light, '--pd': colors.dark };
}

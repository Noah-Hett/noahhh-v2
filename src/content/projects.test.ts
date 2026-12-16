// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PROJECT_SLUGS, projects, type ProjectSlug } from './projects.ts';
import { DISCIPLINE, FIELD_PHOTOS, PROJECT_FIELDS, RECENT_FOCUS } from '../components/Showcase/showcaseContent.ts';

// Slugs are a closed union, so a typo in a lookup table is a compile error (tsc -b checks this file too)
// instead of a bySlug throw that takes down the home page at render.
// @ts-expect-error: not a Project slug.
const typo: ProjectSlug = 'gizmofone';
void typo;

describe('Project slugs', () => {
  it('PROJECT_SLUGS lists exactly the Projects', () => {
    expect([...PROJECT_SLUGS].sort()).toEqual(projects.map((p) => p.slug).sort());
  });

  it('every lookup table key and photo slug is a Project', () => {
    const known = new Set<string>(PROJECT_SLUGS);
    for (const table of [DISCIPLINE, PROJECT_FIELDS, RECENT_FOCUS]) {
      for (const key of Object.keys(table)) expect(known, key).toContain(key);
    }
    for (const photo of Object.values(FIELD_PHOTOS).flat()) expect(known, photo.src).toContain(photo.slug);
  });

  it('every Project has a discipline line and fields', () => {
    for (const slug of PROJECT_SLUGS) {
      expect(DISCIPLINE[slug], slug).toBeDefined();
      expect(PROJECT_FIELDS[slug], slug).toBeDefined();
    }
  });
});

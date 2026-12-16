// Content for the home Recent shelf and Fields, and the All work filter.
// The wording (discipline lines, field names) is a first draft for Noah to
// rewrite.
import type { CSSProperties } from 'react';
import type { VarStyle } from '../blocks/cssVars.ts';
import { challengeOf, projects, type Project, type ProjectSlug } from '../../content/projects.ts';

/** Recent card crop: where each cover sits in the tall card (CSS
    object-position). Picked per image so the crop keeps what explains the
    Project rather than the middle: mauve's phone, PanelCal's day columns
    and the stack, the product in hand for the photos. Unlisted = centre. */
export const RECENT_FOCUS: Partial<Record<ProjectSlug, string>> = {
  panelcal: '36% 50%',
  mauve: '100% 50%',
  thermes: '44% 50%',
  bietub: '52% 50%',
  gizmophone: '50% 50%',
  'busk-radio': '50% 50%',
  'ic-hack-26': '50% 50%',
  icrs: '50% 50%',
};

/** Short discipline line per Project (draft; from each meta.scope).
    Rendered with the site's dot between parts (components/Dotted.tsx). */
export const DISCIPLINE: Record<ProjectSlug, string[]> = {
  gizmophone: ['Electronics', 'Interaction'],
  'busk-radio': ['Human-centred design', 'UI'],
  'ic-hack-26': ['Brand identity', 'Merch'],
  panelcal: ['Web app', 'Design + build'],
  bietub: ['Product design engineering'],
  icrs: ['Brand identity'],
  thermes: ['Wearable', 'Prototyping'],
  mauve: ['App + service design'],
};

/** Width / height of an image already used by a Project (cover or body),
    so photos can be laid out at their own ratio before they load. */
export function aspectOf(src: string): number {
  for (const p of projects) {
    const found: { width: number; height: number }[] = [];
    if (p.cover.kind === 'image' && p.cover.src === src) found.push(p.cover);
    for (const g of p.groups) {
      for (const b of g.blocks) {
        if (b.kind === 'image' && b.src === src) found.push(b);
        else if (b.kind === 'gallery') found.push(...b.images.filter((i) => i.src === src));
        else if (b.kind === 'showcase') found.push(...[b.image, ...(b.strip ?? [])].filter((i) => i.src === src));
      }
    }
    if (found[0]) return found[0].width / found[0].height;
  }
  return 4 / 3;
}

export function bySlug(slug: ProjectSlug): Project {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`showcaseContent: unknown slug ${slug}`);
  return p;
}

/** "December 2026" → sortable month index; "Current" sorts newest. */
function dateKey(p: Project): number {
  const d = challengeOf(p).meta.date;
  const m = d.match(/([A-Za-z]+)\s+(\d{4})/);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const month = new Date(`${m[1]} 1, 2000`).getMonth();
  return Number(m[2]) * 12 + (Number.isNaN(month) ? 0 : month);
}

export function newestFirst(list: Project[]): Project[] {
  return [...list].sort((a, b) => dateKey(b) - dateKey(a));
}

/** Still image that represents a Project on a small tile. */
export function tileImage(p: Project): string {
  if (p.cover.kind === 'video') return p.cover.card?.poster ?? p.cover.poster;
  return p.cover.card?.src ?? p.cover.src;
}

/** Sizes for the Recent card image (tileImage), so the big tall cards
    load the 1600 / 2400 covers on large or dense screens. */
export function tileSrcSet(p: Project): string | undefined {
  if (p.cover.kind === 'video') return undefined;
  const set = p.cover.card ? p.cover.card.srcSet : p.cover.srcSet;
  return set?.map((s) => `${s.src} ${s.width}w`).join(', ');
}

export function titleStyle(p: Project): CSSProperties {
  return {
    fontFamily: `"${p.font.family}", ${p.font.fallback ?? 'system-ui, sans-serif'}`,
    fontFeatureSettings: 'normal',
    fontStretch: 'normal',
    letterSpacing: p.font.letterSpacing,
  };
}

/** Per-Project palette as custom properties (light / dark pair). */
export function paletteVars(p: Project): VarStyle {
  return { '--pl': p.colors.light, '--pd': p.colors.dark };
}

/** The four fields (home Fields rows, the All work filter). */
export const FIELDS = [
  { id: 'hardware', name: 'Hardware' },
  { id: 'interaction', name: 'Interaction' },
  { id: 'app-service', name: 'App + Service' },
  { id: 'brand', name: 'Brand' },
] as const;
export type FieldId = (typeof FIELDS)[number]['id'];

/** Which fields each Project counts towards (the All work filter). Every
    Project needs an entry (the type enforces it); [] shows it under All only. */
export const PROJECT_FIELDS: Record<ProjectSlug, FieldId[]> = {
  gizmophone: ['hardware', 'interaction'],
  'busk-radio': ['interaction', 'app-service'],
  'ic-hack-26': ['brand'],
  panelcal: ['interaction', 'app-service'],
  bietub: ['hardware'],
  icrs: ['brand'],
  thermes: ['hardware'],
  mauve: ['app-service'],
};

export const isField = (v: string | null): v is FieldId => FIELDS.some((f) => f.id === v);

/** Year for the list index: "2025", or "Now" for ongoing work. */
export function yearOf(p: Project): string {
  const d = challengeOf(p).meta.date;
  return d.match(/\d{4}/)?.[0] ?? (/current/i.test(d) ? 'Now' : d);
}

/** A photo on a Fields row; it opens its Project.
    `framed`: the image has see-through areas (device renders, UI,
    artwork sheets), so it sits on its Project colour with a little space
    around it instead of straight on the page. */
export interface FieldPhoto {
  src: string;
  slug: ProjectSlug;
  framed?: boolean;
}

const R2 = 'https://media.noahhh.com';

/** Fields: each field shown through the Projects that prove it (names
    from FIELDS). */
export const FIELD_PHOTOS: Record<FieldId, FieldPhoto[]> = {
  hardware: [
    { src: `${R2}/gizmophone/construct-1600.avif`, slug: 'gizmophone' },
    { src: `${R2}/bietub/sensinglayer-1600.avif`, slug: 'bietub', framed: true },
    { src: `${R2}/thermes/printedear-1600.avif`, slug: 'thermes' },
  ],
  interaction: [
    { src: `${R2}/gizmophone/in-use-1600.avif`, slug: 'gizmophone' },
    { src: `${R2}/busk-radio/devicehero-1600.avif`, slug: 'busk-radio', framed: true },
    { src: `${R2}/panelcal/addtaskbutton-1600.avif`, slug: 'panelcal', framed: true },
  ],
  'app-service': [
    { src: '/posters/mauve/cover-800.avif', slug: 'mauve', framed: true },
    { src: `${R2}/busk-radio/app-hero-1600.avif`, slug: 'busk-radio', framed: true },
    { src: `${R2}/panelcal/currentdesign-1600.avif`, slug: 'panelcal', framed: true },
  ],
  brand: [
    // The crowd in IC Hack shirts, the ICRS brand assets sheet, then the
    // IC Hack lanyards.
    { src: `${R2}/ic-hack-26/group-photo-1600.avif`, slug: 'ic-hack-26' },
    { src: `${R2}/icrs/assets.svg`, slug: 'icrs', framed: true },
    { src: `${R2}/ic-hack-26/lanyards-1600.avif`, slug: 'ic-hack-26', framed: true },
  ],
};

/** Field photos sit in frames ~170-320px tall, so the 800px variant (every
    R2 -1600 AVIF has one) covers them even on 2x screens; the 1600 stays
    as the top step. Other sources (SVG, local posters) load as they are. */
export function photoSrcSet(src: string): string | undefined {
  if (!src.endsWith('-1600.avif')) return undefined;
  return `${src.replace(/-1600\.avif$/, '-800.avif')} 800w, ${src} 1600w`;
}

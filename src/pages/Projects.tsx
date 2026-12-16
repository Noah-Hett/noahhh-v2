import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { coverWebp, projects, type Project, type ProjectCover } from '../content/projects.ts';
import { useProjectFonts } from '../components/blocks/useProjectChrome.ts';
import { prefersReducedMotion } from '../utils/reducedMotion.ts';
import { useLazyVideo } from '../utils/useLazyVideo.ts';
import ChoiceGroup from '../components/ChoiceGroup.tsx';
import Dotted from '../components/Dotted.tsx';
import {
  DISCIPLINE,
  FIELDS,
  PROJECT_FIELDS,
  isField,
  newestFirst,
  yearOf,
  type FieldId,
} from '../components/Showcase/showcaseContent.ts';
import './Projects.css';

// Feature/stretch reset: Project fonts render as designed, not with the
// body's Instrument Sans stylistic sets (see .project-title).
function titleStyle(p: Project): CSSProperties {
  return {
    fontFamily: `"${p.font.family}", ${p.font.fallback ?? 'system-ui, sans-serif'}`,
    fontFeatureSettings: 'normal',
    fontStretch: 'normal',
    letterSpacing: p.font.letterSpacing,
  };
}

function saveData(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData === true
  );
}

// Evaluated once per mount (not per cover): save-data and reduced-motion
// visitors never autoplay — poster stills only. Matches FeaturedCard.
function useMotionSafeVideo(): boolean {
  const [ok] = useState(() => !saveData() && !prefersReducedMotion());
  return ok;
}

// Cover media shared by both views. Images render as-is; video covers
// play muted loops inline (the card loop, poster-backed) only when
// `active` — gallery tiles are always active, list previews only while
// their row's sweep is running, so hidden rows cost a poster fetch, not
// an autoplaying stream. Inactive or motion-unsafe covers render the
// poster image only — no autoplay.
function CoverMedia({
  cover,
  active = true,
  motionOK,
}: {
  cover: ProjectCover;
  active?: boolean;
  motionOK: boolean;
}) {
  if (cover.kind === 'image' && cover.cardVideo) {
    return <DeviceVideo clip={cover.cardVideo} active={active} motionOK={motionOK} />;
  }
  if (cover.kind === 'image') {
    const thumb = cover.card ?? cover;
    return (
      <picture className="pimg">
        <source type="image/avif" srcSet={thumb.src} />
        <img
          src={coverWebp(thumb.src)}
          alt=""
          aria-hidden="true"
          width={thumb.width}
          height={thumb.height}
          loading="lazy"
          decoding="async"
        />
      </picture>
    );
  }
  if (!motionOK || !active) {
    return (
      <img
        src={cover.poster}
        alt=""
        aria-hidden="true"
        width={cover.width}
        height={cover.height}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return <CoverVideo cover={cover} />;
}

// Transparent device loop (image cover's cardVideo) on the Project wash.
// Same lazy rules as CoverVideo: nothing fetched until near the viewport,
// plays only on screen (and, in the list, only while its row is active).
// Safari is the only browser that renders HEVC alpha and the only one that
// claims video/quicktime, so it gets the .mov; everyone else the WebM.
type DeviceClip = NonNullable<Extract<ProjectCover, { kind: 'image' }>['cardVideo']>;

function pickDeviceSrc(clip: DeviceClip): string {
  if (!clip.srcHevc || typeof document === 'undefined') return clip.src;
  const probe = document.createElement('video');
  return probe.canPlayType('video/quicktime; codecs="hvc1"') ? clip.srcHevc : clip.src;
}

function DeviceVideo({ clip, active, motionOK }: { clip: DeviceClip; active: boolean; motionOK: boolean }) {
  // Inactive list rows and reduced motion: poster only, never the stream
  // (same rule as CoverMedia's video covers).
  return (
    <span className="pw-device">
      {motionOK && active ? (
        <DeviceLoop clip={clip} />
      ) : (
        <img
          src={clip.poster}
          alt=""
          aria-hidden="true"
          width={clip.width}
          height={clip.height}
          loading="lazy"
          decoding="async"
        />
      )}
    </span>
  );
}

function DeviceLoop({ clip }: { clip: DeviceClip }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src] = useState(() => pickDeviceSrc(clip));
  useLazyVideo(ref, src, true, clip.poster);
  return (
    <video
      ref={ref}
      width={clip.width}
      height={clip.height}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}

// Tiles play the silent 720p card loop (a fraction of the hero file),
// loaded lazily and paused off screen — see useLazyVideo.
function CoverVideo({ cover }: { cover: Extract<ProjectCover, { kind: 'video' }> }) {
  const ref = useRef<HTMLVideoElement>(null);
  // The poster goes through useLazyVideo too: as an attribute it would
  // download at once for every cover on the page.
  useLazyVideo(ref, cover.card?.srcMobile ?? cover.src, true, cover.poster);
  return (
    <video
      ref={ref}
      width={cover.width}
      height={cover.height}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}

// Gallery: tessellated masonry, native aspect ratios, Project name slides
// up over the image bottom on hover/focus (Project's own display face).
function GalleryView({ items, motionOK }: { items: Project[]; motionOK: boolean }) {
  return (
    <ul className="pw-gallery">
      {items.map((p) => (
        <li key={p.slug} className="pw-cell">
          <Link
            to={`/project/${p.slug}`}
            className="pw-tile"
            data-cursor="arrow"
            style={{ '--pl': p.colors.light, '--pd': p.colors.dark } as CSSProperties}
          >
            <figure className="pw-figure">
              <CoverMedia cover={p.cover} motionOK={motionOK} />
              <figcaption className="pw-cap">
                <span className="pw-cap-title" style={titleStyle(p)} data-texture={p.font.texture}>
                  {p.title}
                </span>
              </figcaption>
            </figure>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// List: big default-face titles; preview reveals inline into the row's
// right-side space on hover/focus, capped to the text-row height.
// Titles only — no dates or summaries. Each row carries its Project's
// flip pair as vars (same rule as FeaturedCard/FeaturedCard.css: light OS
// uses light as wash, dark OS flips) for the hover colour sweep.
//
// Hover-commit: CSS transitions reverse mid-flight when the pointer
// leaves early, which reads as clunky on fast wipes. So rows are driven
// by an .is-active class instead of :hover — activation is instant,
// release waits until the entrance has had time to finish (plus the CSS
// linger), so every sweep runs whole and wipes cascade row-to-row.
const ENTER_MS = 1050;

function ListView({ items, details, motionOK }: { items: Project[]; details: boolean; motionOK: boolean }) {
  // A set, not a single slug: a fast wipe leaves earlier rows finishing
  // their sweep while the new row starts its own (cascade, not cut-off).
  const [active, setActive] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, number>());
  const since = useRef(new Map<string, number>());

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current.clear();
    },
    [],
  );

  const clearTimer = (slug: string): void => {
    const t = timers.current.get(slug);
    if (t !== undefined) {
      window.clearTimeout(t);
      timers.current.delete(slug);
    }
  };

  const activate = (slug: string): void => {
    clearTimer(slug);
    if (!since.current.has(slug)) since.current.set(slug, Date.now());
    setActive((cur) => {
      if (cur.has(slug)) return cur;
      const next = new Set(cur);
      next.add(slug);
      return next;
    });
  };

  const deactivate = (slug: string): void => {
    const started = since.current.get(slug) ?? Date.now();
    const remaining = Math.max(0, ENTER_MS - (Date.now() - started));
    clearTimer(slug);
    timers.current.set(
      slug,
      window.setTimeout(() => {
        timers.current.delete(slug);
        since.current.delete(slug);
        setActive((cur) => {
          if (!cur.has(slug)) return cur;
          const next = new Set(cur);
          next.delete(slug);
          return next;
        });
      }, remaining),
    );
  };

  // One type size for every row, set by the longest title shown, so the
  // longest still fits on one line beside its preview (Projects.css).
  const longest = Math.max(...items.map((p) => p.title.length), 4);
  return (
    <ol className={`pw-list${details ? ' has-details' : ''}`} style={{ '--chars': longest } as CSSProperties}>
      {items.map((p) => (
        <li key={p.slug} className="pw-item">
          <Link
            to={`/project/${p.slug}`}
            className={`pw-row${active.has(p.slug) ? ' is-active' : ''}`}
            style={{ '--pl': p.colors.light, '--pd': p.colors.dark } as CSSProperties}
            onMouseEnter={() => activate(p.slug)}
            onMouseLeave={() => deactivate(p.slug)}
            onFocus={() => activate(p.slug)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) deactivate(p.slug);
            }}
          >
            <span className="pw-line">
              <span className="pw-name">{p.title}</span>
              <span className="pw-preview" aria-hidden="true">
                <CoverMedia cover={p.cover} active={active.has(p.slug)} motionOK={motionOK} />
              </span>
            </span>
            {details && (
              <span className="pw-details">
                <Dotted items={[...(DISCIPLINE[p.slug] ?? []), yearOf(p)]} />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Both views read the same manifest — a toggle, not two pages. The
// gallery keeps the manifest's order (its masonry flows down the columns,
// so the order is the layout); the list runs newest first. The view and
// Details choices persist in localStorage so coming back (refresh,
// back-nav, header link) lands where you left; the field filter lives in
// the URL (?d=hardware) so the home Fields rows can link into it.
type View = 'gallery' | 'list';
type Detail = 'off' | 'on';

const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'gallery', label: 'Gallery' },
  { value: 'list', label: 'List' },
];
const FIELD_OPTIONS: { value: 'all' | FieldId; label: string }[] = [
  { value: 'all', label: 'All' },
  ...FIELDS.map((f) => ({ value: f.id, label: f.name })),
];
const DETAIL_OPTIONS: { value: Detail; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
];

function useStored<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const v = window.localStorage.getItem(key) as T | null;
      return v && allowed.includes(v) ? v : fallback;
    } catch {
      // Storage blocked (private mode, strict settings): default.
      return fallback;
    }
  });
  const set = (next: T): void => {
    setValue(next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // Private mode etc: the choice just doesn't persist.
    }
  };
  return [value, set] as const;
}

export default function Projects() {
  // Gallery captions render in each Project's display face (same as the
  // Home Selected cards) — the faces load with this page.
  useProjectFonts(projects);
  const motionOK = useMotionSafeVideo();
  const [view, setView] = useStored<View>('pw-view', ['gallery', 'list'], 'gallery');
  const [detail, setDetail] = useStored<Detail>('pw-details', ['off', 'on'], 'off');
  const [params, setParams] = useSearchParams();
  const raw = params.get('d');
  const field: 'all' | FieldId = isField(raw) ? raw : 'all';
  const pickField = (next: 'all' | FieldId): void => {
    const p = new URLSearchParams(params);
    if (next === 'all') p.delete('d');
    else p.set('d', next);
    setParams(p, { replace: true, preventScrollReset: true });
  };
  const inField = field === 'all' ? projects : projects.filter((p) => PROJECT_FIELDS[p.slug]?.includes(field));
  // Filtering swaps the grid silently, so a polite live region says what's shown.
  const fieldName = FIELDS.find((f) => f.id === field)?.name;
  const shown = `Showing ${inField.length} ${inField.length === 1 ? 'project' : 'projects'}${fieldName ? ` in ${fieldName}` : ''}`;

  return (
    <main className="page page-projects pw">
      <title>All work</title>
      <h1 className="pw-sr">All work</h1>
      <p className="pw-sr" role="status">
        {shown}
      </p>
      <div className="pw-controls">
        <ChoiceGroup className="pw-toggle" label="View" options={VIEW_OPTIONS} value={view} onChange={setView} />
        <div className="pw-filters">
          <div className="pw-filter">
            <span className="pw-filter-label" aria-hidden="true">Field</span>
            <ChoiceGroup label="Field" options={FIELD_OPTIONS} value={field} onChange={pickField} />
          </div>
          {view === 'list' && (
            <div className="pw-filter">
              <span className="pw-filter-label" aria-hidden="true">Details</span>
              <ChoiceGroup label="Details" options={DETAIL_OPTIONS} value={detail} onChange={setDetail} />
            </div>
          )}
        </div>
      </div>
      {view === 'gallery' ? (
        <GalleryView items={inField} motionOK={motionOK} />
      ) : (
        <ListView items={newestFirst(inField)} details={detail === 'on'} motionOK={motionOK} />
      )}
    </main>
  );
}

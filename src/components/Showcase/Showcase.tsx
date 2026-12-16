// Home WORK band sections around the featured cards: the section titles,
// the Recent shelf and Fields (see docs/ideas/showcase.md). Each sits
// inside .work and inherits its gutter.
//
// Motion: things enter on a trigger with a slow stagger (cards lift, text
// rises behind a mask); the Recent colour is the one scroll-linked part,
// sliding up behind the cards. Where a row scrolls sideways, its rule
// carries a thumb showing how much there is and where you are
// (useScrollCue).
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Arrow, Roll } from '../ButtonParts.tsx';
import Dotted from '../Dotted.tsx';
import type { Project } from '../../content/projects.ts';
import { useInView } from '../../utils/useInView.ts';
import type { VarStyle } from '../blocks/cssVars.ts';
import {
  DISCIPLINE,
  FIELDS,
  FIELD_PHOTOS,
  photoSrcSet,
  RECENT_FOCUS,
  aspectOf,
  bySlug,
  tileImage,
  tileSrcSet,
} from './showcaseContent.ts';
import { paletteVars, titleStyle } from '../../content/projectStyle.ts';
import './Showcase.css';

const delay = (i: number, step = 0.08, base = 0): VarStyle => ({ '--d': `${(base + i * step).toFixed(2)}s` });

/* ---------------------------------------------------------- Scroll cue */

// Writes the scroller's visible share and position onto `host` as
// --cue-w / --cue-x (0–1) and toggles .is-scrollable, so a rule can draw a
// thumb. Re-measures on scroll, resize and whenever `key` changes.
function useScrollCue(scroller: RefObject<HTMLElement | null>, host: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const el = scroller.current;
    const h = host.current;
    if (!el || !h) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = el.scrollWidth - el.clientWidth;
      const can = max > 2;
      h.classList.toggle('is-scrollable', can);
      if (!can) return;
      const w = el.clientWidth / el.scrollWidth;
      h.style.setProperty('--cue-w', w.toFixed(4));
      h.style.setProperty('--cue-x', ((el.scrollLeft / max) * (1 - w)).toFixed(4));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // The drawer opens over ~0.6s; measure again once it has.
    const late = window.setTimeout(update, 700);
    el.addEventListener('scroll', queue, { passive: true });
    const ro = new ResizeObserver(queue);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      el.removeEventListener('scroll', queue);
      ro.disconnect();
    };
  }, [scroller, host, key]);
}

// Mouse drag to scroll a sideways row (touch and trackpads scroll it
// natively). A drag swallows the click that ends it, so it never opens a
// card by accident.
function useDragScroll(scroller: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let startX = 0;
    let startLeft = 0;
    let down = false;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (el.scrollWidth <= el.clientWidth) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) {
        moved = true;
        el.classList.add('is-dragging');
      }
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      el.classList.remove('is-dragging');
    };
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    const noDrag = (e: DragEvent) => e.preventDefault();
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    el.addEventListener('dragstart', noDrag);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('dragstart', noDrag);
    };
  }, [scroller]);
}

/** Section title with a rule under it (Recent, Fields). */
export function SectionTitle({ title }: { title: string }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.5);
  return (
    <div ref={ref} className={`sc sc-head${inView ? ' in' : ''}`}>
      <h3 className="sc-title">
        <span className="sc-mask">
          <span className="sc-mask-inner">{title}</span>
        </span>
      </h3>
    </div>
  );
}

/* ------------------------------------------------------------ Recent */

// The newest Projects as a sideways shelf of tall cards in their Project
// colour, each image cropped to its RECENT_FOCUS point. The cards lift in
// one after another once in view; their colour slides up behind them tied
// to the scroll (Showcase.css). The title rule doubles as the scroll cue.
export function RecentShelf({ items }: { items: Project[] }) {
  const shelfRef = useRef<HTMLUListElement>(null);
  const hostRef = useRef<HTMLElement>(null);
  // Starts as the shelf's top edge nears the screen (10% early): the wipe
  // starts slowly, so it is already moving when the cards come into view.
  const { ref: copyRef, inView } = useInView<HTMLDivElement>(0, '0px 0px 10% 0px');
  useScrollCue(shelfRef, hostRef);
  useDragScroll(shelfRef);
  return (
    <section className="sc sc-recent" aria-label="Recent projects" ref={hostRef}>
      <SectionTitle title="Recent" />
      <div ref={copyRef} className={`sc-shelf-wrap${inView ? ' in' : ''}`}>
        <ul className="sc-shelf" ref={shelfRef}>
          {items.map((p, i) => (
            <li key={p.slug} style={{ ...paletteVars(p.colors), ...delay(i, 0.25, 0.05) }}>
              <Link className="sc-tile" to={`/project/${p.slug}`} draggable={false}>
                {/* Cursor label on the image only; the copy keeps the dot. */}
                <span className="sc-tile-media" data-cursor="arrow">
                  <img
                    src={tileImage(p)}
                    srcSet={tileSrcSet(p)}
                    sizes="(max-width: 600px) 78vw, min(34vw, 620px)"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={{
                      objectPosition: RECENT_FOCUS[p.slug] ?? '50% 50%',
                    }}
                  />
                </span>
                <span className="sc-tile-copy">
                  <span className="sc-mask">
                    <span className="sc-mask-inner sc-tile-title" style={titleStyle(p)} data-texture={p.font.texture}>
                      {p.title}
                    </span>
                  </span>
                  <span className="sc-mask">
                    <span className="sc-mask-inner sc-tile-meta">
                      {DISCIPLINE[p.slug] && <Dotted items={DISCIPLINE[p.slug]} />}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Fields */

// Four typographic rows; photos keep their own aspect ratio.
// Wide screens: hovering a row (or, on touch, the row crossing the middle
// of the screen) floats its photos over the right of the row without
// moving anything, and hovering a photo names its Project.
// Narrow screens: tapping a row drops its photos down beneath it, the
// other rows dim, and the row's rule shows how far the photos scroll.
const NARROW = '(max-width: 860px)';

function useMatch(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

type Field = (typeof FIELDS)[number];

// Wide: the photos float over the row's right side, so they may use all
// the room right of the row's own name (--free on the row), and never
// cover it.
function useFreeWidth(row: RefObject<HTMLLIElement | null>, narrow: boolean): void {
  useEffect(() => {
    const el = row.current;
    if (!el || narrow) return;
    const name = el.querySelector('.sc-mask-inner');
    if (!name) return;
    let live = true;
    const measure = () => {
      if (!live) return;
      const range = document.createRange();
      range.selectNodeContents(name);
      const textRight = range.getBoundingClientRect().right;
      const box = el.getBoundingClientRect();
      const gap = Math.max(48, box.width * 0.04);
      el.style.setProperty('--free', `${Math.max(0, box.right - textRight - gap)}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // The row name's face may still be loading: measure again once it is.
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [row, narrow]);
}

// The browser picks each photo's file from its displayed width: the
// photo's ratio x the row's frame height (--ph, Showcase.css). Wide: 2.2 x
// the row type (7.5vw, max 9rem) = 16.5vw, max ~317px. Narrow: 44vw, max
// 260px. Rows short of room show the photos smaller still, so this errs
// large, never blurry.
function photoSizes(r: number): string {
  const px = (h: number) => `${Math.ceil(r * h)}px`;
  const vw = (v: number) => `${(r * v).toFixed(1)}vw`;
  return `(max-width: 860px) min(${vw(44)}, ${px(260)}), min(${vw(16.5)}, ${px(317)})`;
}

function FieldRow({
  field,
  i,
  isOpen,
  narrow,
  inView,
  setOpen,
}: {
  field: Field;
  i: number;
  isOpen: boolean;
  narrow: boolean;
  inView: boolean;
  setOpen: (v: number | null) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const photosRef = useRef<HTMLUListElement>(null);
  useScrollCue(photosRef, ref, `${isOpen}${narrow}`);
  useDragScroll(photosRef);
  useFreeWidth(ref, narrow);
  const photos = FIELD_PHOTOS[field.id];
  const panelId = `sc-field-${field.id}`;
  const sumStyle: VarStyle = { '--sum': photos.reduce((t, img) => t + aspectOf(img.src), 0).toFixed(3) };
  return (
    <li
      ref={ref}
      className={`sc-cap${isOpen ? ' is-open' : ''}${inView ? ' in' : ''}`}
      style={delay(i, 0.3)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && !narrow && setOpen(i)}
      onFocus={() => !narrow && setOpen(i)}
    >
      <h4 className="sc-cap-name">
        {narrow ? (
          // Narrow: the name opens the drawer; the drawer ends in a link
          // to the field on All work.
          <button
            type="button"
            className="sc-cap-toggle"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => setOpen(isOpen ? null : i)}
          >
            <span className="sc-mask">
              <span className="sc-mask-inner">{field.name}</span>
            </span>
            <span className="sc-cap-plus" aria-hidden="true" />
          </button>
        ) : (
          // Wide: hovering shows the photos; the name itself opens All
          // work filtered to this field.
          <Link className="sc-cap-toggle" to={`/projects?d=${field.id}`}>
            <span className="sc-mask">
              <span className="sc-mask-inner">{field.name}</span>
            </span>
          </Link>
        )}
      </h4>
      {/* Closed drawers are inert: out of the tab order and hidden from
          screen readers, whichever layout is showing. */}
      <div className="sc-cap-drawer" id={panelId} inert={!isOpen}>
        <div className="sc-cap-drawer-in">
          <ul ref={photosRef} className="sc-cap-photos" style={sumStyle}>
            {photos.map((img, j) => {
              const p = bySlug(img.slug);
              const r = aspectOf(img.src);
              const style: VarStyle = { ...paletteVars(p.colors), ...delay(j, 0.16), '--r': r.toFixed(3) };
              return (
                <li key={img.src} style={style}>
                  <Link
                    to={`/project/${img.slug}`}
                    className={`sc-photo${img.framed ? ' is-framed' : ''}`}
                    draggable={false}
                    data-cursor={p.title}
                    data-cursor-font={titleStyle(p).fontFamily}
                  >
                    <img
                      src={img.src}
                      srcSet={photoSrcSet(img.src)}
                      sizes={photoSizes(r)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <span className="sc-photo-title" style={titleStyle(p)} data-texture={p.font.texture}>
                      {p.title}
                    </span>
                  </Link>
                </li>
              );
            })}
            {narrow && (
              // Last stop of the sideways scroll: the field on All work.
              <li className="sc-cap-more" style={delay(photos.length, 0.16)}>
                <Link className="sc-cap-all btn-line" to={`/projects?d=${field.id}`}>
                  <Roll text={`All ${field.name} work`} />
                  <Arrow dir="right" />
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </li>
  );
}

export function Fields() {
  const [open, setOpen] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const narrow = useMatch(NARROW);
  // One trigger for the whole list (like the collage): the rows then rise
  // in order on their own --d stagger.
  const { ref: inRef, inView } = useInView<HTMLDivElement>(0.2);

  // Switching between layouts closes whatever was open (reset during
  // render, so no frame shows the old row open in the new layout).
  const [layout, setLayout] = useState(narrow);
  if (layout !== narrow) {
    setLayout(narrow);
    setOpen(null);
  }

  // Wide touch screens (tablets): open the row crossing the middle.
  useEffect(() => {
    const list = listRef.current;
    if (!list || narrow || window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    const rows = [...list.children] as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setOpen(rows.indexOf(e.target as HTMLElement));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    rows.forEach((r) => obs.observe(r));
    return () => obs.disconnect();
  }, [narrow]);

  return (
    <section className="sc sc-caps" aria-label="Fields">
      <SectionTitle title="Fields" />
      <div ref={inRef}>
        <ol
          className={`sc-caps-list${narrow ? ' is-narrow' : ''}`}
          ref={listRef}
          onPointerLeave={(e) => e.pointerType === 'mouse' && !narrow && setOpen(null)}
          // Wide: tabbing out of the list closes the row it opened, so the
          // others don't stay dimmed.
          onBlur={(e) => {
            if (!narrow && !e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(null);
          }}
        >
          {FIELDS.map((field, i) => (
            <FieldRow
              key={field.id}
              field={field}
              i={i}
              isOpen={open === i}
              narrow={narrow}
              inView={inView}
              setOpen={setOpen}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ProjectBlock } from '../../content/projects.ts';
import { coverWebp } from '../../content/projects.ts';
import type { VarStyle } from './cssVars.ts';
import { Arrow, Roll } from '../ButtonParts.tsx';

type EmbedBlockType = Extract<ProjectBlock, { kind: 'embed' }>;

// The live site always renders at this desktop width, scaled to fit the
// box, so it shows the same layout as the screenshot instead of falling
// into its own phone layout inside a narrow frame.
const FRAME_W = 1440;

// Live site, click-to-load. Until the visitor asks, this is just a lazy
// local screenshot: no iframe, so none of the embedded site's JS, fonts or
// map tiles are fetched and page scrolling is never captured. "Explore"
// swaps the screenshot for the live iframe in the same box; the outlined
// link always opens the site full-size in a new tab. Under 800px the
// preview hides and only the link shows (see ProjectPage.css).
// Once live, the embedded map would take over the wheel (zoom) whenever
// it passed under the cursor mid-scroll. So the iframe only gets the
// pointer while the visitor is using it: Explore (or a click on the
// shield) hands it over, and leaving the frame puts the shield back, so
// the wheel scrolls the page again.
export default function EmbedBlock({ block }: { block: EmbedBlockType }) {
  const [live, setLive] = useState(false);
  const [scale, setScale] = useState(1);
  const [active, setActive] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const { poster } = block;
  const frameH = Math.round((FRAME_W * poster.height) / poster.width);
  const set = poster.srcSet;
  const avifSet = set?.map((v) => `${v.src} ${v.width}w`).join(', ') ?? poster.src;
  const webpSet = set?.map((v) => `${coverWebp(v.src)} ${v.width}w`).join(', ') ?? coverWebp(poster.src);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!live || !el) return;
    const measure = (): void => setScale(el.clientWidth / FRAME_W);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live]);

  // The parent document sees no pointer events while the pointer is over
  // the iframe, so the first one it sees outside the frame means the
  // visitor has left it.
  useEffect(() => {
    if (!active) return;
    const onOver = (e: PointerEvent): void => {
      if (!frameRef.current?.contains(e.target as Node)) setActive(false);
    };
    document.addEventListener('pointerover', onOver);
    return () => document.removeEventListener('pointerover', onOver);
  }, [active]);

  return (
    <figure className="embed-block">
      <div
        ref={frameRef}
        className="embed-frame"
        style={{ aspectRatio: `${poster.width} / ${poster.height}` }}
      >
        {live ? (
          <>
            <iframe
              src={block.src}
              title={block.title}
              width={FRAME_W}
              height={frameH}
              className={active ? 'is-active' : undefined}
              style={{ '--embed-scale': scale } as VarStyle}
            />
            {!active && (
              <button type="button" className="embed-shield" onClick={() => setActive(true)}>
                <span className="embed-shield-label btn-box btn-box--opaque">Click to use {block.label}</span>
              </button>
            )}
          </>
        ) : (
          <>
            <picture>
              <source type="image/avif" srcSet={avifSet} sizes="(max-width: 2200px) 100vw, 2200px" />
              <img
                src={coverWebp(poster.src)}
                srcSet={webpSet}
                sizes="(max-width: 2200px) 100vw, 2200px"
                alt={poster.alt}
                width={poster.width}
                height={poster.height}
                loading="lazy"
                decoding="async"
              />
            </picture>
            <button type="button" className="embed-explore btn-box btn-box--opaque" onClick={() => {
                setLive(true);
                setActive(true);
              }}>
              <Roll text={`Explore ${block.label} here`} />
            </button>
          </>
        )}
      </div>
      <figcaption className="project-pdf">
        <a className="btn-box" href={block.src} target="_blank" rel="noreferrer">
          <Roll text={`Open ${block.label}`} />
          <span className="visually-hidden"> (opens in new tab)</span>
          <Arrow dir="out" />
        </a>
      </figcaption>
    </figure>
  );
}

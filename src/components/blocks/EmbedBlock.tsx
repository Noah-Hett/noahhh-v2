import { useLayoutEffect, useRef, useState } from 'react';
import type { ProjectBlock } from '../../content/projects.ts';
import { coverWebp } from '../../content/projects.ts';
import type { VarStyle } from './cssVars.ts';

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
export default function EmbedBlock({ block }: { block: EmbedBlockType }) {
  const [live, setLive] = useState(false);
  const [scale, setScale] = useState(1);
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

  return (
    <figure className="embed-block">
      <div
        ref={frameRef}
        className="embed-frame"
        style={{ aspectRatio: `${poster.width} / ${poster.height}` }}
      >
        {live ? (
          <iframe
            src={block.src}
            title={block.title}
            width={FRAME_W}
            height={frameH}
            style={{ '--embed-scale': scale } as VarStyle}
          />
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
            <button type="button" className="embed-explore" onClick={() => setLive(true)}>
              Explore {block.label} here
            </button>
          </>
        )}
      </div>
      <figcaption className="project-pdf">
        <a href={block.src} target="_blank" rel="noreferrer">
          Open {block.label}
          <span className="visually-hidden"> (opens in new tab)</span>
        </a>
      </figcaption>
    </figure>
  );
}

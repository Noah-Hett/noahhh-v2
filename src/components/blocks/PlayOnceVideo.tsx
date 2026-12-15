import { useEffect, useRef, useState } from 'react';
import type { ProjectBlock } from '../../content/projects.ts';
import type { VarStyle } from './cssVars.ts';
import { prefersReducedMotion } from '../../utils/reducedMotion.ts';
import { Roll } from '../ButtonParts.tsx';

type VideoBlock = Extract<ProjectBlock, { kind: 'video' }>;

// Body video that plays once: muted, starts when half of it is on screen,
// pauses while scrolled away, and stops on its last frame with a Replay
// button. Reduced motion never autoplays — it shows Play instead.
// Sources: HEVC+alpha .mov first, typed video/quicktime so only Safari
// (the one browser that renders HEVC alpha) picks it; everyone else
// falls through to the VP9+alpha WebM.
export default function PlayOnceVideo({ block }: { block: VideoBlock }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [reduced] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const v = videoRef.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    v.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!reduced && !v.ended) v.play().catch(() => undefined);
        } else if (!v.paused) {
          v.pause();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);

  const play = (): void => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) v.currentTime = 0;
    setEnded(false);
    v.play().catch(() => undefined);
  };

  const showButton = ended || (reduced && !started);

  return (
    <figure
      className={block.backdrop ? 'video-block has-backdrop' : 'video-block'}
      style={block.backdrop ? ({ '--backdrop': `url("${block.backdrop}")` } as VarStyle) : undefined}
    >
      {block.backdrop && <div className="video-backdrop" aria-hidden="true" />}
      <div className="video-frame">
        <video
          ref={videoRef}
          poster={block.poster}
          width={block.width}
          height={block.height}
          muted
          playsInline
          preload="none"
          aria-label={block.alt}
          onPlay={() => {
            setStarted(true);
            setEnded(false);
          }}
          onEnded={() => setEnded(true)}
        >
          {block.srcHevc && <source src={block.srcHevc} type='video/quicktime; codecs="hvc1"' />}
          <source src={block.src} type="video/webm" />
        </video>
        {showButton && (
          <button type="button" className="video-replay btn-box btn-box--opaque" onClick={play}>
            <Roll text={ended ? 'Replay' : 'Play'} />
          </button>
        )}
      </div>
      {block.body && <figcaption className="video-copy">{block.body}</figcaption>}
    </figure>
  );
}

// Cursor companion (fine pointers only). The system cursor stays; a small
// dot trails just below-right of it. When the pointer rests on something
// marked `data-cursor`, the dot opens into a label box (square corners, like
// the site's other boxes) showing that text, or an arrow for
// `data-cursor="arrow"`, and shrinks back into the dot on leaving. The
// box takes the hovered Project's colours when the element (or an
// ancestor) sets --pl / --pd (filled with the strong one, text in the
// light one, flipped in dark mode), else the site ink. The resting dot
// uses --cursor-dot. `data-cursor-font` sets the label's typeface.
//
// Only inside `data-cursor-zone` areas, and hidden there over text fields,
// iframes and buttons. Touch devices never see any of
// this. One rAF loop eases the position; nothing re-renders.
import { useEffect, useRef } from 'react';
import { PAGE_SWAP_EVENT } from '../../utils/navGuard.ts';
import { CURSOR_ON } from './cursorIntent.ts';
import './Cursor.css';

type State = 'dot' | 'label' | 'hidden';

const NATIVE = 'input, textarea, select, [contenteditable="true"], iframe';
// Off by default: the dot only shows inside a `data-cursor-zone` (the home
// intro and WORK band), and steps aside there over the site's buttons
// (fill, line and rolling labels), which answer the pointer themselves.
const ZONE = '[data-cursor-zone]';
const OFF = '.btn-box, .btn-line, .btn-roll';
const ARROW = '→';
// Label box: fixed height, text padding either side (px).
const BOX_H = 38;
const PAD_X = 16;
// Where the dot sits relative to the pointer tip: below-right, clear of
// the arrow.
const OFF_X = 28;
const OFF_Y = 34;
// Hover intent: the label only opens once the pointer has rested on an
// image this long, so sweeping across the page doesn't set it flickering.
const INTENT = 320;
// Grace: after leaving a labelled image the label holds this long, so
// crossing the gap to the next image switches it straight over instead
// of shrinking to the dot and waiting out INTENT again.
const GRACE = 180;
// Trail: share of the remaining distance covered per frame (lower = slacker).
const SLACK = 0.11;

export default function Cursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const box = boxRef.current;
    const text = textRef.current;
    if (!root || !box || !text) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const html = document.documentElement;
    html.classList.add('has-cursor-dot');

    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;
    let seen = false;
    let key = '';
    let under: Element | null = null;

    const place = () => {
      raf = 0;
      const k = still ? 1 : SLACK;
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      if (Math.abs(x - cx) < 0.1 && Math.abs(y - cy) < 0.1) {
        cx = x;
        cy = y;
      }
      root.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      if (cx !== x || cy !== y) raf = requestAnimationFrame(place);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };

    // The element the open label belongs to carries data-cursor-on, so a
    // component can act on the same intent the label shows (the collage
    // only opens a Project once its label is up: ViewMore.tsx).
    let on: HTMLElement | null = null;
    const mark = (el: HTMLElement | null) => {
      if (el === on) return;
      on?.removeAttribute(CURSOR_ON);
      on = el;
      on?.setAttribute(CURSOR_ON, '');
    };

    const apply = (state: State, label = '', font = '', bg = '', ink = '', target: HTMLElement | null = null) => {
      mark(state === 'label' ? target : null);
      const next = `${state}|${label}|${font}|${bg}|${ink}`;
      if (next === key) return;
      key = next;
      root.dataset.state = state;
      root.style.setProperty('--cur-bg', bg || 'var(--text-primary)');
      root.style.setProperty('--cur-ink', ink || 'var(--surface-page)');
      if (state === 'label') {
        text.textContent = label;
        text.style.fontFamily = font;
        const w = label === ARROW ? BOX_H : Math.ceil(text.scrollWidth) + PAD_X * 2;
        box.style.width = `${w}px`;
        box.style.height = `${BOX_H}px`;
      } else {
        box.style.width = '';
        box.style.height = '';
      }
    };

    let pending = '';
    let timer = 0;
    const set = (state: State, label = '', font = '', bg = '', ink = '', target: HTMLElement | null = null) => {
      const next = `${state}|${label}|${font}|${bg}|${ink}`;
      // Off a label onto plain page: hold it open for the grace period.
      if (state === 'dot' && key.startsWith('label') && !still) {
        if (next === pending) return;
        clearTimeout(timer);
        pending = next;
        timer = window.setTimeout(() => {
          pending = '';
          apply('dot');
        }, GRACE);
        return;
      }
      // Already open (or holding), or moving between labelled images:
      // change at once.
      if (state !== 'label' || key.startsWith('label') || still) {
        clearTimeout(timer);
        pending = '';
        return apply(state, label, font, bg, ink, target);
      }
      if (next === pending) return;
      clearTimeout(timer);
      pending = next;
      // Until the intent passes, stay (or become) the plain dot.
      apply('dot');
      timer = window.setTimeout(() => {
        pending = '';
        apply(state, label, font, bg, ink, target);
      }, INTENT);
    };

    const resolve = (el: Element | null) => {
      under = el;
      if (!seen || !el) return set('hidden');
      if (!el.closest(ZONE) || el.closest(NATIVE) || el.closest(OFF)) return set('hidden');
      const target = el.closest<HTMLElement>('[data-cursor]');
      if (target) {
        const raw = target.dataset.cursor ?? '';
        const cs = getComputedStyle(target);
        const pl = cs.getPropertyValue('--pl').trim();
        const pd = cs.getPropertyValue('--pd').trim();
        // The Project's strong colour (the one its text uses) as the fill, so
        // the label stands out on its own colour (Recent cards) and on photos.
        const [bg, ink] = pl && pd ? (dark.matches ? [pl, pd] : [pd, pl]) : ['', ''];
        return set('label', raw === 'arrow' ? ARROW : raw, target.dataset.cursorFont ?? '', bg, ink, target);
      }
      return set('dot');
    };
    // What's under the pointer can change without it moving (scroll, a
    // page swap, the transition cover): look again at the last position.
    const recheck = () => {
      if (seen) resolve(document.elementFromPoint(x - OFF_X, y - OFF_Y));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX + OFF_X;
      y = e.clientY + OFF_Y;
      if (!seen) {
        seen = true;
        cx = x;
        cy = y;
      }
      if (e.target !== under || key.startsWith('hidden')) resolve(e.target as Element);
      kick();
    };
    const onLeave = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        under = null;
        set('hidden');
      }
    };
    const upTimers: number[] = [];
    const onUp = () => {
      // A click may navigate: look again once the cover is up and again
      // after the swap (PAGE_SWAP_EVENT).
      upTimers.forEach(clearTimeout);
      upTimers.length = 0;
      upTimers.push(window.setTimeout(recheck, 60), window.setTimeout(recheck, 500));
    };
    let scrollQueued = false;
    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        recheck();
      });
    };
    const onBlur = () => {
      under = null;
      set('hidden');
    };

    set('hidden');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeave);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('blur', onBlur);
    window.addEventListener(PAGE_SWAP_EVENT, recheck);
    return () => {
      html.classList.remove('has-cursor-dot');
      mark(null);
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      upTimers.forEach(clearTimeout);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener(PAGE_SWAP_EVENT, recheck);
    };
  }, []);

  return (
    <div className="cur" ref={rootRef} data-state="hidden" aria-hidden="true">
      <div className="cur-box" ref={boxRef}>
        <span className="cur-text" ref={textRef} />
      </div>
    </div>
  );
}

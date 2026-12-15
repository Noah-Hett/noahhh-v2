// Click effects for the shared button styles (src/styles/buttons.css).
// One delegated listener pair on the document covers every .btn-line /
// .btn-box (and the See all pill) — no per-component wiring, and buttons
// added later pick it up for free. Client only: call once from main.tsx.
//
//   .btn-line  pointerdown → a 2px ripple from the pointer; click → pinch
//   .btn-box   click → the label rolls down once
// Both restart on every click (class removed, reflow, re-added).

import { prefersReducedMotion } from './reducedMotion.ts';

const CLICK_TARGETS = '.btn-line, .btn-box, .dock-pill, .dock-tile, .overlay-mask > a';

function restart(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

export function installButtonFx(): void {
  if (typeof document === 'undefined') return;

  document.addEventListener('pointerdown', (e) => {
    if (prefersReducedMotion() || e.button !== 0) return;
    const el = (e.target as Element | null)?.closest?.('.btn-line');
    if (!el || (el as HTMLButtonElement).disabled) return;
    const rect = el.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.setProperty('--x', `${e.clientX - rect.left}px`);
    el.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  });

  document.addEventListener('click', (e) => {
    if (prefersReducedMotion()) return;
    const el = (e.target as Element | null)?.closest?.(CLICK_TARGETS);
    if (!el || (el as HTMLButtonElement).disabled) return;
    restart(el, 'is-clicked');
  });

  // Clear once the element's own click animations have all finished
  // (the ripple is a separate child and cleans itself up).
  document.addEventListener('animationend', (e) => {
    const el = (e.target as Element | null)?.closest?.('.is-clicked');
    if (!el) return;
    const running = el
      .getAnimations({ subtree: true })
      .some((a) => a instanceof CSSAnimation && a.playState === 'running' && a.animationName !== 'btn-ripple');
    if (!running) el.classList.remove('is-clicked');
  });
}

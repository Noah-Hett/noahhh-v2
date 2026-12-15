// Worn wordmark texture for Project titles (ProjectFont.texture: 'worn').
// IC Hack 26's wordmark has roughened, inky edges baked into its outlines;
// this rebuilds that look on live text with an SVG filter: low-frequency
// noise displaces the glyph edges, then a blur + alpha threshold rounds
// them off so they read as ink spread rather than grain.
//
// SVG filter values are in px, so one filter can't suit a 200px title and
// a 30px card title. Each [data-texture="worn"] element gets a filter
// sized to its own font size (bucketed to 2px so similar sizes share one).
// Delegated like buttonFx: a MutationObserver picks up titles as routes
// render, a ResizeObserver re-sizes them as fluid type changes.
// Client only: call once from main.tsx.

const SELECTOR = '[data-texture="worn"]';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Tuned against the wordmark artwork (fonts-v2-themed.svg), per 1px of
// font size: wobble frequency, edge displacement, edge softening.
const FREQ = 4;
const SHIFT = 0.06;
const SOFTEN = 0.0133;

let defs: SVGSVGElement | null = null;
const made = new Set<number>();

function ensureFilter(size: number): string {
  const id = `worn-${size}`;
  if (made.has(size)) return id;
  if (!defs) {
    defs = document.createElementNS(SVG_NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.style.position = 'absolute';
    document.body.appendChild(defs);
  }
  defs.insertAdjacentHTML(
    'beforeend',
    `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${(FREQ / size).toFixed(5)}" numOctaves="2" seed="3" result="n"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="n" scale="${(SHIFT * size).toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>` +
      `<feGaussianBlur stdDeviation="${(SOFTEN * size).toFixed(2)}"/>` +
      `<feComponentTransfer><feFuncA type="linear" slope="12" intercept="-5"/></feComponentTransfer>` +
      `</filter>`,
  );
  made.add(size);
  return id;
}

function apply(el: HTMLElement): void {
  const px = parseFloat(getComputedStyle(el).fontSize);
  if (!px) return;
  const size = Math.max(2, Math.round(px / 2) * 2);
  el.style.filter = `url(#${ensureFilter(size)})`;
}

export function installWornText(): void {
  if (typeof document === 'undefined' || typeof ResizeObserver === 'undefined') return;

  const sized = new ResizeObserver((entries) => {
    for (const e of entries) apply(e.target as HTMLElement);
  });
  const seen = new WeakSet<Element>();

  const take = (el: HTMLElement): void => {
    if (seen.has(el)) return;
    seen.add(el);
    apply(el);
    sized.observe(el);
  };

  const scan = (root: Element | Document): void => {
    if (root instanceof HTMLElement && root.matches(SELECTOR)) take(root);
    root.querySelectorAll<HTMLElement>(SELECTOR).forEach(take);
  };

  const start = (): void => {
    scan(document);
    // Only look inside what was added, not the whole page per mutation.
    new MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach((n) => n instanceof Element && scan(n));
    }).observe(document.body, { childList: true, subtree: true });
  };

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}

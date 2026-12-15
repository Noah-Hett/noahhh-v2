// Navigation guards for the page transition (components/PageTransition).
// Client only: call installNavGuard() once from main.tsx.
//
// 1. Repeat taps. The router commits the URL on the first tap, so a second
//    tap on the same link pushed a second history entry for the page
//    already on its way in, and the transition played twice. A click on an
//    internal link to the URL already showing is now cancelled (handlers
//    such as the header's noahhh scroll-to-top still run).
//    Back buttons (history.back) can't be caught that way: they call
//    claimBack() first, so a double tap doesn't go back twice.
//
// 2. Swipe back / forward. iOS (and macOS Safari, Android Chrome) already
//    animate the gesture with a snapshot of the page, so our cover playing
//    afterwards repeats it. consumeUAPop() tells PageTransition the last
//    back/forward was one of these, and it swaps instantly instead.
//    hasUAVisualTransition says so directly where supported (Safari 18+,
//    Chrome 123+); older iOS falls back to "a touch started at the screen
//    edge just before", away from any link or button.

let busy = false;
let lastBack = 0;
let uaPop = false;
let edgeTouchAt = 0;

const EDGE_PX = 16;
const EDGE_WINDOW_MS = 2000;
// Covers the gap between a Back tap and the transition starting.
const BACK_REPEAT_MS = 800;

/** PageTransition sets this while a transition runs. */
export function setNavBusy(value: boolean): void {
  busy = value;
}

/** True while a page transition runs (the outgoing page is still showing). */
export function isNavBusy(): boolean {
  return busy;
}

/** Fired on window when the incoming page has swapped in, and when the
    cover has fully left. Anything that reads the page (the header's
    current-place marker) re-checks then. */
export const PAGE_SWAP_EVENT = 'pagetransition:swap';

/**
 * For history.back() buttons: false when a navigation is already under
 * way (ignore the tap); otherwise records this tap and returns true.
 */
export function claimBack(): boolean {
  const now = Date.now();
  if (busy || now - lastBack < BACK_REPEAT_MS) return false;
  lastBack = now;
  return true;
}

/** True once if the latest back/forward came with the browser's own animation. */
export function consumeUAPop(): boolean {
  const v = uaPop;
  uaPop = false;
  return v;
}

function sameUrlLink(e: MouseEvent): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = (e.target as Element | null)?.closest?.('a[href]');
  if (!(a instanceof HTMLAnchorElement)) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download')) return false;
  const href = a.getAttribute('href') ?? '';
  // Hash links (Contact) have their own scroll handling.
  if (href.includes('#')) return false;
  let url: URL;
  try {
    url = new URL(a.href);
  } catch {
    return false;
  }
  return (
    url.origin === window.location.origin &&
    url.pathname === window.location.pathname &&
    url.search === window.location.search
  );
}

export function installNavGuard(): void {
  if (typeof window === 'undefined') return;

  // Capture phase: runs before React's handlers, so the router's Link sees
  // defaultPrevented and doesn't push.
  document.addEventListener(
    'click',
    (e) => {
      if (sameUrlLink(e)) e.preventDefault();
    },
    true,
  );

  document.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (!t) return;
      const atEdge = t.clientX <= EDGE_PX || t.clientX >= window.innerWidth - EDGE_PX;
      const onControl = (e.target as Element | null)?.closest?.('a, button, input, textarea, select');
      edgeTouchAt = atEdge && !onControl ? Date.now() : 0;
    },
    { capture: true, passive: true },
  );

  // Registered before the router mounts, so this runs ahead of its listener.
  window.addEventListener(
    'popstate',
    (e) => {
      const ua = (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition;
      uaPop = ua === true || (ua === undefined && Date.now() - edgeTouchAt < EDGE_WINDOW_MS);
      edgeTouchAt = 0;
    },
    true,
  );
}

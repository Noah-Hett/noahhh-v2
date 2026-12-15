import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { prefersReducedMotion } from '../../utils/reducedMotion.ts';
import { useIsMobile } from '../../utils/useIsMobile.ts';
import { useViewportScrollLock } from '../../utils/scrollLock.ts';
import { Roll } from '../ButtonParts.tsx';
import { isNavBusy, PAGE_SWAP_EVENT } from '../../utils/navGuard.ts';
import './SiteHeader.css';

// Mixed page + hash header: brand (home top), About + All work + Archive
// are pages; Contact is a smart hash — it scrolls to #contact in place
// when the current page has one (Home / About / Project pages), and
// falls back to the homepage contact (/#contact) otherwise.

// Card-style header exit: scroll velocity slides the links up out of
// overflow-hidden masks (same expo easing + stagger language as the
// FeaturedCard reveals). Pure slide, no opacity. The away flag is React
// state (not a classList toggle): the loop below must survive re-renders —
// a direct DOM toggle gets wiped the next time React reconciles className
// (e.g. the load-play timeout commit), while the loop still believes the
// bar is hidden and never re-adds it. State flips only on hide/show
// transitions; the per-frame decay math stays in refs. Decay is normalised
// to 60fps units so hide timing matches on 60/120Hz displays.
export default function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstOverlayLinkRef = useRef<HTMLAnchorElement>(null);
  // Current-place marker (see "Where am I" below).
  const navRef = useRef<HTMLElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const overlayMarkRef = useRef<HTMLSpanElement>(null);
  const overlayListRef = useRef<HTMLUListElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const workRef = useRef<HTMLAnchorElement>(null);
  const contactRef = useRef<HTMLAnchorElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  // Hide-on-scroll flag — state, so re-renders (load-play drop, menu
  // toggles) preserve it instead of wiping a hand-toggled class (see above).
  const [away, setAway] = useState(false);
  // Pill surface follows the section under the bar: sections marked
  // [data-header-wash] (Home's white WORK band) switch the link pills to
  // the wash token so they don't read as grey patches on white.
  // data-header-wash="lower-half" counts only the bottom half — for the
  // page→wash gradient band, whose lower half already reads as white.
  const [onWash, setOnWash] = useState(false);
  // Fresh-load entrance (see SiteHeader.css .load-play): one-shot mask-rise
  // cascade, home-only — the header lives outside Routes so it mounts once
  // per app load and never replays on route change, and the delayed rise
  // only makes sense as the tail of the home hero cascade. Direct loads
  // of any other route (or hash / restored-scroll landings where Home
  // skips its intro) show the bar immediately. Skipped entirely under
  // reduced-motion (CSS forces the end state there anyway).
  const [loadPlay, setLoadPlay] = useState(() => {
    if (prefersReducedMotion()) return false;
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== '/') return false;
      if (window.location.hash) return false;
      if (window.scrollY > 80) return false;
    } else if (location.pathname !== '/') {
      return false;
    }
    return true;
  });
  useEffect(() => {
    if (!loadPlay) return;
    // Last stagger lands at 2.66s + 1s duration; drop the class with a
    // small buffer so later transitions own the masks undisturbed.
    const t = window.setTimeout(() => setLoadPlay(false), 3800);
    return () => window.clearTimeout(t);
  }, [loadPlay]);

  // Opening the menu cancels the entrance — the running fill would
  // otherwise keep overriding the menu-open bar-link tuck.
  useEffect(() => {
    if (open) setLoadPlay(false);
  }, [open ]);
  // Overlay logic only applies at ≤600px — tablet and up keep the full
  // inline row, and the overlay isn't rendered there at all (see below).
  const isMobile = useIsMobile(600);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open ]);
  // Mirror for the hide loop below (which attaches once at mount): lets a
  // scroll during the entrance cancel it without re-subscribing.
  const loadPlayRef = useRef(loadPlay);
  useEffect(() => {
    loadPlayRef.current = loadPlay;
  }, [loadPlay]);

  // Viewport scroll lock is owned by boolean state (see scrollLock.ts):
  // held while the menu is open on mobile, released on close/unmount.
  // Holds are reference-counted against PageTransition's, so closing into
  // a route transition can't release the transition's hold (or vice versa).
  // Closing never touches scroll state directly — the hook owns it.
  useViewportScrollLock(open && isMobile);

  // Leaving mobile closes the menu (the overlay unmounts with it).
  const wasMobileRef = useRef(isMobile);
  useEffect(() => {
    if (wasMobileRef.current && !isMobile) setOpen(false);
    wasMobileRef.current = isMobile;
  }, [isMobile]);

  // Route change closes the menu (covers NavLink navigations + back/forward).
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  // While open: force the header shown, move focus into the menu.
  // preventScroll — the viewport is locked; focusing must not fight it.
  useEffect(() => {
    if (!open || !isMobile) return;
    setAway(false);
    firstOverlayLinkRef.current?.focus({ preventScroll: true });
  }, [open, isMobile]);

  // Escape closes the menu and returns focus to the toggle.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!headerRef.current || typeof window === 'undefined') return;
    if (prefersReducedMotion()) return;
    const HIDE_AT = 2; // speed above this hides
    const HOLD = 200; // ms of stillness before return may start
    let speed = 0;
    let hidden = false;
    let last = window.scrollY;
    let lastMove = 0;
    let lastTick = 0;
    let raf = 0;
    const tick = (now: number) => {
      raf = 0;
      // Menu open suspends the hide loop — the header stays put.
      if (openRef.current) {
        lastTick = 0;
        return;
      }
      // Normalise decay to ~60fps units so 120Hz doesn't settle 2x faster.
      const dt = lastTick === 0 ? 1 : Math.min(64, now - lastTick) / 16.7;
      lastTick = now;
      speed += (0 - speed) * Math.min(1, 0.12 * dt);
      if (!hidden && speed > HIDE_AT) {
        hidden = true;
        setAway(true);
      } else if (hidden && speed < 0.5 && performance.now() - lastMove > HOLD) {
        hidden = false;
        setAway(false);
      }
      if (speed > 0.5 || hidden) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTick = 0;
      }
    };
    const onScroll = () => {
      // While the mobile menu is open the header is forced shown.
      if (openRef.current) return;
      // A scroll during the entrance cancels it — headers only (the Home
      // hero intro keeps playing). The one-shot rise animation (fill `both`)
      // would otherwise override the .away transition target for the whole
      // 3.8s window, so early scrolls would never hide the bar. Cancelling
      // here lets this same gesture drive the hide loop below immediately.
      if (loadPlayRef.current) {
        loadPlayRef.current = false;
        setLoadPlay(false);
      }
      const y = window.scrollY;
      // At the very top the return starts at once — no HOLD wait, no
      // velocity settle — but the normal stagger between links is kept.
      // Everywhere else the delayed return applies.
      if (y <= 0) {
        speed = 0;
        last = y;
        lastMove = performance.now();
        if (hidden) {
          hidden = false;
          setAway(false);
        }
        return;
      }
      speed = Math.min(400, speed * 0.5 + Math.abs(y - last) * 0.5);
      last = y;
      lastMove = performance.now();
      if (raf === 0) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Wash detection: on scroll (rAF-throttled), resize, and after route
  // changes (the incoming page swaps in under the transition cover, so
  // re-check once it has rendered). Probe = the pills' vertical centre;
  // the bar is sticky, so that line is fixed in the viewport.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const pill = headerRef.current?.querySelector('.site-nav-list a');
      if (!pill) return;
      const r = pill.getBoundingClientRect();
      const y = r.top + r.height / 2;
      let wash = false;
      document.querySelectorAll('[data-header-wash]').forEach((el) => {
        const b = el.getBoundingClientRect();
        const top =
          el.getAttribute('data-header-wash') === 'lower-half' ? b.top + b.height / 2 : b.top;
        if (top <= y && b.bottom >= y) wash = true;
      });
      setOnWash(wash);
    };
    const request = () => {
      if (raf === 0) raf = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    request();
    const late = window.setTimeout(request, 1200);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      window.clearTimeout(late);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [location.pathname]);


  // Where am I: one marker line under the current page / section, sliding
  // between links when it changes (styles in SiteHeader.css .nav-marker).
  //   - #contact scrolled into view (Home, Project pages) → Contact
  //   - /projects, /project/* → All work
  //   - / → noahhh
  //   - anything else (404) → no marker
  // Re-checked on scroll (rAF-throttled) and when the transition swaps the
  // new page in. Mid-transition the outgoing page is still rendered under
  // the cover, so its #contact is ignored and the URL alone decides: the
  // marker moves to the destination while covered.
  type Place = 'brand' | 'work' | 'contact' | null;
  const [place, setPlace] = useState<Place>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const contact = document.getElementById('contact');
      const path = window.location.pathname;
      let next: Place = null;
      if (!isNavBusy() && contact && contact.getBoundingClientRect().top < window.innerHeight * 0.6) next = 'contact';
      else if (path === '/') next = 'brand';
      else if (path === '/projects' || path.startsWith('/project/')) next = 'work';
      setPlace(next);
    };
    const request = () => {
      if (raf === 0) raf = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener(PAGE_SWAP_EVENT, request);
    request();
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      window.removeEventListener(PAGE_SWAP_EVENT, request);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [location.pathname]);

  // Position the marker under the current link's label. The first
  // placement (and any while it's hidden) snaps; later moves slide.
  const markerShownRef = useRef(false);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const marker = markerRef.current;
    if (!nav || !marker) return;
    const target = place === 'brand' ? brandRef.current : place === 'work' ? workRef.current : place === 'contact' ? contactRef.current : null;
    const measure = () => {
      // A hidden link (Contact on mobile) has no box: drop the marker.
      if (!target || target.offsetParent === null) {
        marker.classList.add('off');
        markerShownRef.current = false;
        return;
      }
      // Layout offsets, not getBoundingClientRect: the links slide up out
      // of their masks while the bar hides (a transform), and a place
      // change mid-hide (e.g. Contact's smooth scroll) must not bake that
      // slide into the marker. offset* ignore transforms. The link is the
      // label's offsetParent (position: relative), .site-nav the link's.
      const label = target.querySelector<HTMLElement>('.btn-roll');
      const snap = !markerShownRef.current;
      if (snap) marker.classList.add('instant');
      marker.style.left = `${target.offsetLeft + (label?.offsetLeft ?? 0)}px`;
      marker.style.width = `${label?.offsetWidth ?? target.offsetWidth}px`;
      // Same line the hover state draws: 3px above the pill's bottom edge.
      marker.style.top = `${target.offsetTop + target.offsetHeight - 4}px`;
      marker.classList.remove('off');
      if (snap) {
        void marker.offsetWidth;
        marker.classList.remove('instant');
      }
      markerShownRef.current = true;
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(nav);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro?.disconnect();
  }, [place, isMobile]);

  // Same marker inside the mobile menu: a 2px line under the current
  // link's label. Layout offsets again (the links rise in on a transform).
  // The menu stays laid out while closed (visibility hidden), so it can be
  // measured before it opens; it only appears once the links have risen.
  useLayoutEffect(() => {
    const list = overlayListRef.current;
    const mark = overlayMarkRef.current;
    if (!list || !mark) return;
    const measure = () => {
      const a = place ? list.querySelector<HTMLElement>(`a[data-place="${place}"]`) : null;
      const label = a?.querySelector<HTMLElement>('.btn-roll');
      if (!a || !label) {
        mark.classList.add('off');
        return;
      }
      mark.style.left = `${a.offsetLeft + label.offsetLeft}px`;
      mark.style.width = `${label.offsetWidth}px`;
      mark.style.top = `${a.offsetTop + label.offsetTop + label.offsetHeight + 2}px`;
      mark.classList.remove('off');
    };
    measure();
    // Re-measure when the menu's type resizes (rotation: the links are 12vw).
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(list);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro?.disconnect();
  }, [place, isMobile, open]);

  const closeMenu = () => {
    setOpen(false);
  };

  // Same-page closes leave focus on a link that is about to go inert —
  // return it to the toggle so keyboard/SR users don't drop to <body>.
  const closeMenuToToggle = () => {
    setOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  // Brand is home: already on / → smooth-scroll to top instead of
  // re-navigating (same-route NavLink clicks don't scroll otherwise).
  const onBrand = (e: MouseEvent<HTMLAnchorElement>) => {
    const wasOpen = open;
    if (wasOpen) closeMenuToToggle();
    if (location.pathname !== '/') return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    window.history.replaceState(null, '', '/');
  };

  const onContact = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const wasOpen = open;
    if (wasOpen) closeMenuToToggle();
    const el = document.getElementById('contact');
    if (el) {
      // Double rAF: the scroll-lock release lands in a passive effect after
      // close, so wait past paint — a single frame can still run locked and
      // the scroll gets swallowed.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        });
      });
      window.history.replaceState(null, '', '#contact');
    } else {
      navigate('/#contact');
    }
  };

  return (
    <header
      ref={headerRef}
      className={`site-header${open ? ' menu-open' : ''}${loadPlay ? ' load-play' : ''}${away ? ' away' : ''}${onWash ? ' on-wash' : ''}`}
    >
      <nav ref={navRef} className="site-nav" aria-label="Primary">
        <ul className="site-nav-list">
          <li className="nav-mask nav-d1 brand">
            <NavLink ref={brandRef} to="/" onClick={onBrand}>
              <Roll text="noahhh" copy="HOME" />
            </NavLink>
          </li>
          <li className="nav-mask nav-d2">
            <NavLink ref={workRef} to="/projects">
              <Roll text="All work" />
            </NavLink>
          </li>
          <li className="nav-mask hide-mobile nav-d3">
            <a ref={contactRef} href="/#contact" onClick={onContact} aria-current={place === 'contact' ? 'location' : undefined}>
              <Roll text="Contact" />
            </a>
          </li>
          <li className="nav-mask nav-toggle-item nav-d6">
            <button
              ref={toggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="burger-stack" aria-hidden="true">
                <span className="burger-line" />
                <span className="burger-line" />
              </span>
            </button>
          </li>
        </ul>
        {/* Classes beyond nav-marker (off / instant) are toggled directly in
            the layout effect above; the className prop never changes, so
            React leaves them alone. Zero width until first measured. */}
        <span ref={markerRef} className="nav-marker" aria-hidden="true" />
      </nav>
      {/* Mobile-only: desktop/tablet never mount this (no DOM cost, no
          duplicate hrefs). `inert` alone hides it from AT/focus while
          closed; the exit choreography plays through close since the node
          stays mounted while isMobile is true. */}
      {isMobile && (
        <nav id="mobile-menu" className="mobile-overlay" aria-label="Mobile" inert={!open}>
          <ul ref={overlayListRef} className="overlay-list">
            <li className="overlay-mask od-1 brand">
              <NavLink ref={firstOverlayLinkRef} to="/" onClick={onBrand} data-place="brand">
                <Roll text="noahhh" copy="HOME" />
              </NavLink>
            </li>
            <li className="overlay-mask od-2">
              <NavLink to="/projects" onClick={closeMenu} data-place="work">
                <Roll text="All work" />
              </NavLink>
            </li>
            <li className="overlay-mask od-3">
              <a href="/#contact" onClick={onContact} data-place="contact" aria-current={place === 'contact' ? 'location' : undefined}>
                <Roll text="Contact" />
              </a>
            </li>
          </ul>
          {/* Positioned against the overlay (fixed, so the links' offset
              parent too). off is toggled in the effect above. */}
          <span ref={overlayMarkRef} className="overlay-marker off" aria-hidden="true" />
        </nav>
      )}
    </header>
  );
}

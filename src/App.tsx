import { Suspense, lazy, useEffect, type ComponentType } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigationType, useParams, type Location } from 'react-router-dom';
import SiteHeader from './components/SiteHeader/SiteHeader.tsx';
import SiteFooter from './components/SiteFooter/SiteFooter.tsx';
import PageTransition from './components/PageTransition/PageTransition.tsx';
import Cursor from './components/Cursor/Cursor.tsx';
import ProjectErrorBoundary from './components/ProjectErrorBoundary.tsx';
import { prefersReducedMotion } from './utils/reducedMotion.ts';
import Home from './pages/Home.tsx';

// Route-level splitting: everything below the fold ships on demand.
// Home is eager (LCP); the rest lazy so initial JS stays small.
//
// Each lazy route can be preloaded, and once its module has loaded the
// lazy factory hands React a synchronous thenable, so React resolves it
// without suspending: no Suspense fallback ("Loading…") and no footer jump
// when main.tsx preloads the landing route before the first render.
function preloadable<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  let loaded: { default: T } | undefined;
  let pending: Promise<{ default: T }> | undefined;
  const preload = () =>
    (pending ??= load().then((m) => (loaded = m)).catch((err) => {
      // Let a later attempt retry a failed chunk (offline, deploy swap).
      pending = undefined;
      throw err;
    }));
  const Component = lazy(() =>
    loaded ? ({ then: (resolve: (m: { default: T }) => void) => resolve(loaded!) } as Promise<{ default: T }>) : preload(),
  );
  return { Component, preload };
}

const ProjectsRoute = preloadable(() => import('./pages/Projects.tsx'));
const ProjectPageRoute = preloadable(() => import('./pages/ProjectPage.tsx'));
const NotFoundRoute = preloadable(() => import('./pages/NotFound.tsx'));
const Projects = ProjectsRoute.Component;
const ProjectPage = ProjectPageRoute.Component;
const NotFound = NotFoundRoute.Component;

// Intent prefetch map, shared by hover intent, PageTransition (the cover
// duration becomes the loading budget) and main.tsx's first render.
export function preloadForPathname(pathname: string): Promise<unknown> | null {
  if (pathname === '/projects') return ProjectsRoute.preload();
  if (pathname.startsWith('/project/')) return ProjectPageRoute.preload();
  if (pathname === '/') return null;
  return NotFoundRoute.preload();
}

// Hash scrolling only: React Router doesn't scroll on its own, so any
// #hash scrolls to that element (retried briefly so lazy pages can mount
// first). Plain route changes scroll in PageTransition's under-cover swap
// (top on PUSH, restored position on POP) — never here, or the restore
// gets clobbered when the transition releases the hold. Held while the
// transition owns the scroll position.
function ScrollManager({ location, held }: { location: Location; held: boolean }) {
  const { pathname, hash } = location;
  useEffect(() => {
    if (held || !hash) return;
    const id = hash.slice(1);
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      } else if (tries < 10) {
        tries += 1;
        timer = window.setTimeout(attempt, 100);
      }
    };
    attempt();
    return () => window.clearTimeout(timer);
  }, [pathname, hash, held]);
  return null;
}

// One broken Project entry must not blank the whole app — the boundary
// catches validateProject throws and shows a fallback for that page only.
function ProjectRoute() {
  const { slug } = useParams();
  return (
    <ProjectErrorBoundary slug={slug}>
      <ProjectPage />
    </ProjectErrorBoundary>
  );
}

// Project pages close with the ContactSection end prompt — the big
// footer never renders there. Footer follows the displayed route (not the
// URL) so it swaps under full cover and never flashes.
export function Shell() {
  const location = useLocation();
  const navigationType = useNavigationType();

  // Custom scroll restoration (top on PUSH, saved position on POP) lives in
  // PageTransition — tell the browser not to fight it on traversals.
  useEffect(() => {
    try {
      window.history.scrollRestoration = 'manual';
    } catch {
      // Non-supporting browsers: no-op, PageTransition still positions.
    }
  }, []);

  // Intent prefetch: hovering or keyboard-focusing an internal link warms
  // its chunk, mirroring the motion-lab prototype. Rejections are swallowed
  // — a failed prefetch just means the navigation attempt loads it instead.
  useEffect(() => {
    const warm = (anchor: HTMLAnchorElement | null) => {
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/')) return;
      let pathname = href;
      try {
        pathname = new URL(href, window.location.origin).pathname;
      } catch {
        pathname = href;
      }
      void preloadForPathname(pathname)?.catch(() => {});
    };
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Element) warm(e.target.closest('a[href]'));
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Element) warm(e.target.closest('a[href]'));
    };
    document.addEventListener('pointerover', onPointer);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('pointerover', onPointer);
      document.removeEventListener('focusin', onFocus);
    };
  }, []);

  return (
    <>
      <Cursor />
      <SiteHeader />
      <PageTransition location={location} action={navigationType} preload={preloadForPathname}>
        {(displayLocation, active) => (
          <>
            <ScrollManager location={displayLocation} held={active} />
            <Suspense fallback={<p>Loading…</p>}>
              <Routes location={displayLocation}>
                <Route path="/" element={<Home />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/project/:slug" element={<ProjectRoute />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            {!displayLocation.pathname.startsWith('/project/') && <SiteFooter />}
          </>
        )}
      </PageTransition>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}

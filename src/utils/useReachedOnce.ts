import { useEffect, useState, type RefObject } from 'react';

// Load-once trigger: true from the first time the element comes within `rootMargin` of the viewport, or is
// found already scrolled past (above it). The second case matters on Back: the scroll position is restored
// after mount in one jump, straight past the element, and an IntersectionObserver reports nothing for a
// jump that never overlaps the viewport. A passive scroll check catches it.
export function useReachedOnce<T extends Element>(ref: RefObject<T | null>, rootMargin: string): boolean {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reached) return;
    if (!('IntersectionObserver' in window)) {
      setReached(true);
      return;
    }
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setReached(true), { rootMargin });
    const onScroll = () => {
      if (el.getBoundingClientRect().bottom < 0) setReached(true);
    };
    obs.observe(el);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [ref, rootMargin, reached]);
  return reached;
}

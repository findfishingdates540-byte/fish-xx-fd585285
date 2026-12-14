import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { getRestoredScrollPosition } from '@/lib/route-scroll';

export function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollPositions = useRef(new Map<string, number>());
  const currentKey = useRef(location.key);
  const restoring = useRef(false);

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    const saveCurrentPosition = () => {
      if (!restoring.current) {
        scrollPositions.current.set(currentKey.current, window.scrollY);
      }
    };

    window.addEventListener('scroll', saveCurrentPosition, { passive: true });
    // Capture before React replaces a tall feed with a shorter profile. After
    // that replacement the browser can already have clamped scrollY to zero.
    document.addEventListener('click', saveCurrentPosition, true);
    window.addEventListener('popstate', saveCurrentPosition);
    return () => {
      window.removeEventListener('scroll', saveCurrentPosition);
      document.removeEventListener('click', saveCurrentPosition, true);
      window.removeEventListener('popstate', saveCurrentPosition);
    };
  }, []);

  useLayoutEffect(() => {
    // Never save the outgoing position here: its DOM has already been replaced.
    currentKey.current = location.key;

    const targetPosition = getRestoredScrollPosition(
      navigationType,
      scrollPositions.current.get(location.key),
    );
    if (targetPosition === null) {
      restoring.current = false;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return;
    }

    restoring.current = true;
    const deadline = Date.now() + 10000;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const cancelRestoration = () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      restoring.current = false;
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
        cancelRestoration();
      }
    };
    const restorePosition = () => {
      if (cancelled) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll >= targetPosition) {
        window.scrollTo({ top: targetPosition, left: 0, behavior: 'instant' });
        restoring.current = false;
        return;
      }
      // Slow requests and cached infinite pages can take longer than two seconds.
      if (Date.now() >= deadline) {
        restoring.current = false;
        return;
      }
      retryTimer = setTimeout(restorePosition, 50);
    };

    window.addEventListener('wheel', cancelRestoration, { passive: true });
    window.addEventListener('touchstart', cancelRestoration, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    // Let the outgoing page transition finish before restoring the destination's scroll.
    retryTimer = setTimeout(restorePosition, 250);
    return () => {
      cancelRestoration();
      window.removeEventListener('wheel', cancelRestoration);
      window.removeEventListener('touchstart', cancelRestoration);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [location.key, navigationType]);

  return null;
}

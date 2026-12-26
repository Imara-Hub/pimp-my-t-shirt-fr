'use client';

import { useEffect } from 'react';
import { isScrolled } from './header-scroll';

/**
 * Only for browsers without scroll-state container queries (Firefox, Safari today): marks the top
 * bar `data-scrolled` once the page has moved, which the bar's CSS reads for its deeper shadow.
 * Browsers with the queries do it in CSS alone and this does nothing.
 */
export function HeaderScroll({ targetId }: { targetId: string }) {
  useEffect(() => {
    if (CSS.supports('container-type', 'scroll-state')) return;
    const bar = document.getElementById(targetId);
    if (!bar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      bar.toggleAttribute('data-scrolled', isScrolled(window.scrollY));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetId]);
  return null;
}

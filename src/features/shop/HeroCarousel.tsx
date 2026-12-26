'use client';

import { Box, chakra, HStack, VisuallyHidden } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { nearestSlide, wrapIndex } from './hero-carousel';
import styles from './hero.module.css';
import { ChevronLeftIcon, ChevronRightIcon, Icon } from './Icons';
import { NO_SCROLLBAR } from './scroll';

const SLIDE_TIME_MS = 7000;

const REDUCE = '(prefers-reduced-motion: reduce)';
const reducedMotion = () => window.matchMedia(REDUCE).matches;

/** Whether the buyer accepts motion (false on the server: nothing turns before the page runs). */
function useMotionOk(): boolean {
  return useSyncExternalStore(
    (change) => {
      const query = window.matchMedia(REDUCE);
      query.addEventListener('change', change);
      return () => query.removeEventListener('change', change);
    },
    () => !reducedMotion(),
    () => false,
  );
}

/** Whether this browser tab is in the background. */
function useTabHidden(): boolean {
  return useSyncExternalStore(
    (change) => {
      document.addEventListener('visibilitychange', change);
      return () => document.removeEventListener('visibilitychange', change);
    },
    () => document.hidden,
    () => false,
  );
}

/**
 * The home hero: full slides that swipe (the browser's own scrolling, snapping to each slide),
 * glass arrows on each side and story-style markers. Slides turn by themselves every 7 s (unless
 * the buyer asked for less motion); they wait while the pointer or focus is on the hero or the tab
 * is hidden, and after the buyer moves them the 7 s start again from that slide.
 * The slide reached is announced to screen readers after the buyer moved it.
 */
export function HeroCarousel({ label, children }: { label: string; children: ReactNode }) {
  const t = useTranslations('shop.home');
  const track = useRef<HTMLDivElement>(null);
  const slides = Children.toArray(children);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const motionOk = useMotionOk();
  const tabHidden = useTabHidden();
  const playing = count > 1 && motionOk;
  const [held, setHeld] = useState(false);
  // The buyer stopped the turning (WCAG 2.2.2): it stays stopped until they start it again.
  const [stopped, setStopped] = useState(false);
  const [status, setStatus] = useState('');
  const pending = useRef<number | null>(null);
  const byBuyer = useRef(false);

  const go = useCallback(
    (to: number, fromBuyer: boolean) => {
      const el = track.current;
      if (!el || count < 2) return;
      const next = wrapIndex(to, count);
      byBuyer.current = fromBuyer;
      pending.current = next;
      setIndex(next);
      el.scrollTo({ left: next * el.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' });
    },
    [count],
  );

  // The marker follows the slide while it moves; the rest waits until the scrolling settles.
  useEffect(() => {
    const el = track.current;
    if (!el || count < 2) return;
    let frame = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      pending.current = null;
      const i = nearestSlide(el.scrollLeft, el.clientWidth, count);
      setIndex(i);
      if (byBuyer.current) setStatus(t('slide', { n: i + 1, total: count }));
    };
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (pending.current === null) {
            setIndex(nearestSlide(el.scrollLeft, el.clientWidth, count));
          }
        });
      }
      if (!('onscrollend' in window)) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settle, 120);
      }
    };
    // A swipe is the buyer's move: announce where it lands.
    const onTouch = () => {
      byBuyer.current = true;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('scrollend', settle);
    el.addEventListener('pointerdown', onTouch, { passive: true });
    el.addEventListener('wheel', onTouch, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('scrollend', settle);
      el.removeEventListener('pointerdown', onTouch);
      el.removeEventListener('wheel', onTouch);
      if (frame) cancelAnimationFrame(frame);
      clearTimeout(settleTimer);
    };
  }, [count, t]);

  const running = playing && !stopped && !held && !tabHidden;

  const glassButton = {
    type: 'button' as const,
    className: styles.glass,
    boxSize: { md: '11', lg: '12' },
    position: 'absolute' as const,
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: '1',
    display: { base: 'none', md: 'grid' },
    rounded: 'full',
    placeItems: 'center',
    cursor: 'pointer',
    focusVisibleRing: 'outside' as const,
  };

  return (
    <Box
      as="section"
      aria-roledescription="carousel"
      aria-label={label}
      position="relative"
      h="full"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      {/* The controls come before the slides, so keyboard users meet them first. */}
      {count > 1 ? (
        <>
          <chakra.button
            {...glassButton}
            aria-label={t('previous')}
            onClick={() => go(index - 1, true)}
            insetStart={{ md: '4', lg: '5' }}
          >
            <ChevronLeftIcon />
          </chakra.button>
          <chakra.button
            {...glassButton}
            aria-label={t('next')}
            onClick={() => go(index + 1, true)}
            insetEnd={{ md: '4', lg: '5' }}
          >
            <ChevronRightIcon />
          </chakra.button>
        </>
      ) : null}
      {count > 1 ? (
        <HStack
          position="absolute"
          bottom={{ base: '4', md: '6' }}
          insetX={{ base: '5', md: '20', lg: '24' }}
          gap="3"
          zIndex="1"
        >
          <HStack as="nav" aria-label={t('chooseSlide')} gap="1.5" flex="1" maxW={{ md: 'xs' }}>
            {slides.map((_, i) => (
              <chakra.button
                key={i}
                type="button"
                aria-label={t('slide', { n: i + 1, total: count })}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i, true)}
                flex="1"
                py="2.5"
                cursor="pointer"
                rounded="full"
                focusVisibleRing="outside"
              >
                <span className={styles.marker}>
                  {i === index ? (
                    <span
                      key={`${i}-${playing}`}
                      className={`${styles.fill} ${playing ? styles.timer : styles.done}`}
                      data-paused={running ? undefined : ''}
                      style={{ ['--hero-time' as string]: `${SLIDE_TIME_MS}ms` }}
                      onAnimationEnd={() => go(index + 1, false)}
                    />
                  ) : null}
                </span>
              </chakra.button>
            ))}
          </HStack>
          {playing ? (
            <chakra.button
              type="button"
              className={styles.glass}
              boxSize="8"
              flexShrink={0}
              display="grid"
              placeItems="center"
              rounded="full"
              cursor="pointer"
              focusVisibleRing="outside"
              aria-label={stopped ? t('play') : t('pause')}
              onClick={() => setStopped((s) => !s)}
            >
              {stopped ? <PlayIcon /> : <PauseIcon />}
            </chakra.button>
          ) : null}
        </HStack>
      ) : null}

      <Box
        ref={track}
        className={styles.track}
        display="flex"
        h="full"
        overflowX="auto"
        scrollSnapType="x mandatory"
        css={NO_SCROLLBAR}
      >
        {slides.map((slide, i) => (
          <Box
            key={i}
            flex="0 0 100%"
            h="full"
            scrollSnapAlign="center"
            scrollSnapStop="always"
            role="group"
            aria-roledescription="slide"
            aria-label={t('slide', { n: i + 1, total: count })}
            data-active={i === index ? '' : undefined}
            className={styles.slide}
          >
            {slide}
          </Box>
        ))}
      </Box>

      <VisuallyHidden role="status" aria-live="polite">
        {status}
      </VisuallyHidden>
    </Box>
  );
}

const PauseIcon = () => (
  <Icon width="14" height="14" fill="currentColor" stroke="none">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </Icon>
);

const PlayIcon = () => (
  <Icon width="14" height="14" fill="currentColor" stroke="none">
    <path d="M7 5.5v13a1 1 0 0 0 1.5.9l10.5-6.5a1 1 0 0 0 0-1.8L8.5 4.6A1 1 0 0 0 7 5.5z" />
  </Icon>
);

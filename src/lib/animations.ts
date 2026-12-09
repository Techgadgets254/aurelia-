import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const INTERNEST_EASE = 'power3.out';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useSmoothScroll() {
  useEffect(() => {
    // Ensure native browser scroll is never locked across routes, iframes, or mobile touch viewports
    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflow = '';

    const onResize = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);
}

export function useScrollRevealSection(
  containerRef: React.RefObject<HTMLElement | null>,
  refreshKey?: unknown
) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // Word mask reveals
      el.querySelectorAll<HTMLElement>('[data-reveal="words"]').forEach((heading) => {
        const innerWords = heading.querySelectorAll('.rv-i');
        if (!innerWords.length) return;
        gsap.fromTo(
          innerWords,
          { yPercent: 115 },
          {
            yPercent: 0,
            duration: 1.05,
            stagger: 0.04,
            ease: INTERNEST_EASE,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: heading,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });

      // Upward prose / button reveal
      el.querySelectorAll<HTMLElement>('[data-reveal="up"]').forEach((node, idx) => {
        gsap.fromTo(
          node,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            delay: Math.min(idx * 0.025, 0.16),
            ease: INTERNEST_EASE,
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: node,
              start: 'top 94%',
              once: true,
            },
          }
        );
      });

      // Architectural curtain ClipPath open() reveal + slow optical settle
      el.querySelectorAll<HTMLElement>('[data-reveal="open"]').forEach((box) => {
        const img = box.querySelector('img');
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: box,
            start: 'top 90%',
            once: true,
          },
        });

        tl.fromTo(
          box,
          { clipPath: 'inset(10% 4% 4% 4% round 22px)', opacity: 0.15, y: 22 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 22px)',
            opacity: 1,
            y: 0,
            duration: 1.25,
            ease: INTERNEST_EASE,
            clearProps: 'clipPath,opacity,transform',
          },
          0
        );

        if (img) {
          tl.fromTo(
            img,
            { scale: 1.12 },
            {
              scale: 1,
              duration: 1.65,
              ease: INTERNEST_EASE,
              clearProps: 'transform',
            },
            0
          );
        }
      });

      // Scrubbed image parallax inside cropped containers
      el.querySelectorAll<HTMLElement>('[data-parallax="image"]').forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement || img,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      });

      // Staggered card grids
      el.querySelectorAll<HTMLElement>('[data-reveal="cards"]').forEach((grid) => {
        const cards = grid.querySelectorAll<HTMLElement>('[data-reveal-card]');
        if (!cards.length) return;
        gsap.fromTo(
          cards,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.065,
            ease: INTERNEST_EASE,
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: grid,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });
    }, el);

    // Keep ScrollTrigger coordinates accurate as async content & lazy images resolve
    let refreshRaf = 0;
    const scheduleRefresh = () => {
      if (refreshRaf) cancelAnimationFrame(refreshRaf);
      refreshRaf = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleRefresh)
        : null;
    observer?.observe(el);

    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 300);

    return () => {
      if (refreshRaf) cancelAnimationFrame(refreshRaf);
      window.clearTimeout(timer);
      observer?.disconnect();
      ctx.revert();
    };
  }, [containerRef, refreshKey]);
}

export function usePageTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = title;
    if (description) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', description);
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', title);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', description);
    }
  }, [title, description]);
}

export function useOnceRef() {
  return useRef(false);
}

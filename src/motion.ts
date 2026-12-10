import { useEffect } from 'react';

/** Dark from 18:30 until 06:00, light during the day (the visitor's own clock). */
export function themeForNow(d = new Date()): 'light' | 'dark' {
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= 18 * 60 + 30 || m < 6 * 60 ? 'dark' : 'light';
}

/** Applies a theme straight away (no animated switch, so it stays fast on any phone). */
export function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

/** Fades sections in once as they scroll into view. */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -5% 0px', threshold: 0.05 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

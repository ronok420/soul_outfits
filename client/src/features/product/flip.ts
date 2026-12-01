import { useLayoutEffect, type RefObject } from 'react';
import { animate } from 'motion/react';

interface Source { slug: string; rect: DOMRect; at: number }
let source: Source | null = null;
/** Called by a product card / hanger on click: remember where its image is. */
export const markFlip = (slug: string, el: Element | null) => {
  source = el ? { slug, rect: el.getBoundingClientRect(), at: performance.now() } : null;
};

/**
 * Shared-element transition: the gallery stage grows out of the card image that was clicked.
 * Whatever happens (React StrictMode double-run, route change, interrupted animation) the inline transform is always
 * cleared again, so the photo can never get stuck at the small starting size.
 */
export function useFlipIn(ref: RefObject<HTMLElement | null>, slug: string) {
  useLayoutEffect(() => {
    const s = source, el = ref.current;
    if (!s || !el || s.slug !== slug || performance.now() - s.at > 2500 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = el.getBoundingClientRect();
    const targetTop = t.top + window.scrollY; // after navigation the page sits at scrollY 0
    const dx = s.rect.left - t.left, dy = s.rect.top - targetTop;
    const sx = s.rect.width / t.width, sy = s.rect.height / t.height;
    const reset = () => { el.style.transform = ''; el.style.transformOrigin = ''; el.style.willChange = ''; el.style.zIndex = ''; };
    el.style.transformOrigin = '0 0'; el.style.willChange = 'transform'; el.style.zIndex = '30';
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`; // no flash of the final position before the first frame
    const a = animate(el, { x: [dx, 0], y: [dy, 0], scaleX: [sx, 1], scaleY: [sy, 1] }, { duration: 0.7, ease: [0.16, 1, 0.3, 1] });
    const done = setTimeout(() => { reset(); if (source === s) source = null; }, 900); // hard stop even if the animation promise never settles
    return () => { clearTimeout(done); a.stop(); reset(); };
  }, [slug, ref]);
}

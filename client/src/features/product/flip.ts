import { useLayoutEffect, type RefObject } from 'react';
import { animate } from 'motion/react';

interface Source { slug: string; rect: DOMRect; at: number; scrollY: number }
let source: Source | null = null;
/** Called by a product card on click: remember where its image is. */
export const markFlip = (slug: string, el: Element | null) => {
  source = el ? { slug, rect: el.getBoundingClientRect(), at: performance.now(), scrollY: window.scrollY } : null;
};
/** Shared-element transition: the gallery stage grows out of the card image that was clicked. */
export function useFlipIn(ref: RefObject<HTMLElement | null>, slug: string) {
  useLayoutEffect(() => {
    const s = source; source = null;
    const el = ref.current;
    if (!s || !el || s.slug !== slug || performance.now() - s.at > 2000 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = el.getBoundingClientRect();
    // after navigation the page sits at scrollY 0, so target viewport top == document top
    const targetTop = t.top + window.scrollY;
    const dx = s.rect.left - t.left, dy = s.rect.top - targetTop;
    const sx = s.rect.width / t.width, sy = s.rect.height / t.height;
    el.style.transformOrigin = '0 0';
    el.style.willChange = 'transform';
    el.style.zIndex = '30';
    const a = animate(el, { x: [dx, 0], y: [dy, 0], scaleX: [sx, 1], scaleY: [sy, 1] }, { duration: 0.75, ease: [0.16, 1, 0.3, 1] });
    a.then(() => { el.style.willChange = ''; el.style.transform = ''; el.style.zIndex = ''; });
    return () => a.stop();
  }, [slug, ref]);
}

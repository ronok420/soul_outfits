import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { useIsDesktop, useReducedMotion } from '../hooks/useMediaQuery';
import { cn } from '../lib/cn';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Clip-path wipe on scroll into view. Renders plain children under prefers-reduced-motion. */
export function Reveal({ children, className, delay = 0, from = 'bottom' }: { children: ReactNode; className?: string; delay?: number; from?: 'bottom' | 'left' }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  const hidden = from === 'left' ? 'inset(0 100% 0 0)' : 'inset(100% 0 0 0)';
  return (
    <motion.div className={className} initial={{ clipPath: hidden }} whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.1, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

/** Slow settle: image starts at 1.08 scale and eases to 1. */
export function Settle({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return <motion.div className={className} initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 2.2, ease: EASE, delay }}>{children}</motion.div>;
}

/** Headline revealed line by line from behind a mask. Pass an array of lines (ReactNode each). */
export function SplitLines({ lines, className, lineClassName, delay = 0.1, stagger = 0.12, as: Tag = 'h1', style }: { lines: ReactNode[]; className?: string; lineClassName?: string; delay?: number; stagger?: number; as?: 'h1' | 'h2' | 'p'; style?: React.CSSProperties }) {
  const reduced = useReducedMotion();
  return (
    <Tag className={className} style={style}>
      {lines.map((l, i) => (
        <span key={i} className={cn('block overflow-hidden px-[0.08em] -mx-[0.08em] pb-[0.1em] -mb-[0.1em]', lineClassName)}>
          <motion.span className="block" initial={reduced ? false : { y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1.05, ease: EASE, delay: delay + i * stagger }}>{l}</motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Desktop-only 3D tilt toward the pointer with a moving light glare. Renders a plain box on touch / reduced motion. */
export function Tilt({ children, className, max = 7, glare = true }: { children: ReactNode; className?: string; max?: number; glare?: boolean }) {
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0), gx = useMotionValue(50), gy = useMotionValue(50), glow = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 180, damping: 18, mass: 0.5 }), sry = useSpring(ry, { stiffness: 180, damping: 18, mass: 0.5 });
  const bg = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.28), transparent 52%)`;
  const ref = useRef<HTMLDivElement>(null);
  if (!desktop || reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div ref={ref} className={className} style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000, transformStyle: 'preserve-3d' }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = ref.current!.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * 2 * max); rx.set(-(py - 0.5) * 2 * max); gx.set(px * 100); gy.set(py * 100); glow.set(1);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); glow.set(0); }}>
      {children}
      {glare && <motion.span aria-hidden className="pointer-events-none absolute inset-0 z-[3] rounded-[inherit] mix-blend-soft-light" style={{ background: bg, opacity: glow }} />}
    </motion.div>
  );
}

/** Desktop-only: child drifts toward the pointer inside its box. */
export function Magnetic({ children, strength = 0.28, className }: { children: ReactNode; strength?: number; className?: string }) {
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 }), sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  if (!desktop || reduced) return <div className={cn('inline-block', className)}>{children}</div>;
  return (
    <motion.div ref={ref} className={cn('inline-block', className)} style={{ x: sx, y: sy }}
      onPointerMove={(e) => { const r = ref.current!.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * strength); y.set((e.clientY - (r.top + r.height / 2)) * strength); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}

/**
 * Hover label ("View", "Zoom", "Shop") that sits next to the normal pointer while over elements with data-cursor.
 * The native cursor is never hidden or replaced, and there is no easing, so it tracks the pointer exactly. Desktop only.
 */
export function CustomCursor() {
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const on = desktop && !reduced;
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    let raf = 0, x = 0, y = 0, shown = false, text = '';
    const paint = () => { raf = 0; const n = el.current; if (!n) return; n.style.transform = `translate3d(${x + 18}px, ${y + 18}px, 0)`; };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
      const t = (e.target as Element | null)?.closest?.('[data-cursor]') as HTMLElement | null;
      const next = t?.dataset.cursor ?? '';
      if (next !== text) { text = next; if (el.current) el.current.textContent = text; }
      const want = !!next;
      if (want !== shown) { shown = want; if (el.current) el.current.style.opacity = want ? '1' : '0'; }
    };
    const leave = () => { shown = false; if (el.current) el.current.style.opacity = '0'; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, [on]);
  if (!on) return null;
  return <div ref={el} aria-hidden className="cursor-label pointer-events-none fixed left-0 top-0 z-[999]" style={{ opacity: 0, transform: 'translate3d(-100px,-100px,0)' }} />;
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import { Portal } from '@/shared/ui/Portal';
import { useFocusTrap } from '@/shared/hooks/useFocusTrap';
import { assetUrl } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';
import type { ProductImage } from '@/features/catalog/types';

const MIN = 1, MAX = 5, DOUBLE = 2.6;
interface T { s: number; x: number; y: number }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const full = (im: ProductImage) => assetUrl([...im.files].sort((a, b) => b.width - a.width)[0]!.webp); // 2400px (or native) source, loaded only here

interface Props { images: ProductImage[]; index: number; onIndex: (i: number) => void; onClose: () => void; title: string }

export function Lightbox({ images, index, onIndex, onClose, title }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [t, setT] = useState<T>({ s: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const tr = useRef(t); tr.current = t;
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ d0: number; s0: number; t0: T; mid: { x: number; y: number } } | null>(null);
  const pan = useRef<{ sx: number; sy: number; t0: T; moved: boolean } | null>(null);
  const lastTap = useRef({ time: 0, x: 0, y: 0 });
  const im = images[index]!;

  useFocusTrap(root, true, onClose);
  useLayoutEffect(() => { setT({ s: 1, x: 0, y: 0 }); setLoaded(false); }, [index]);

  const fitted = useCallback(() => {
    const r = stage.current!.getBoundingClientRect();
    const ar = (im.width ?? 1) / (im.height ?? 1);
    const w = Math.min(r.width, r.height * ar), h = w / ar;
    return { cw: r.width, ch: r.height, w, h, left: r.left, top: r.top };
  }, [im]);
  const bounded = useCallback((n: T): T => {
    const f = fitted();
    const mx = Math.max(0, (f.w * n.s - f.cw) / 2), my = Math.max(0, (f.h * n.s - f.ch) / 2);
    return { s: n.s, x: n.s <= 1 ? n.x : clamp(n.x, -mx, mx), y: n.s <= 1 ? n.y : clamp(n.y, -my, my) };
  }, [fitted]);
  /** Zoom to scale `s2`, keeping viewport point (cx, cy) stationary. */
  const zoomAt = useCallback((s2: number, cx: number, cy: number, from: T = tr.current) => {
    const f = fitted();
    const px = cx - f.left - f.cw / 2, py = cy - f.top - f.ch / 2;
    const s = clamp(s2, MIN, MAX), k = s / from.s;
    setT(bounded({ s, x: px - (px - from.x) * k, y: py - (py - from.y) * k }));
  }, [fitted, bounded]);
  const zoomCenter = (f: number) => { const r = stage.current!.getBoundingClientRect(); zoomAt(tr.current.s * f, r.left + r.width / 2, r.top + r.height / 2); };

  const go = useCallback((d: number) => onIndex((index + d + images.length) % images.length), [index, images.length, onIndex]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '+' || e.key === '=') zoomCenter(1.5); else if (e.key === '-') zoomCenter(1 / 1.5); else if (e.key === '0') setT({ s: 1, x: 0, y: 0 });
    };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  });
  // non-passive wheel so we can preventDefault page scroll
  useEffect(() => {
    const el = stage.current!;
    const w = (e: WheelEvent) => { e.preventDefault(); zoomAt(tr.current.s * Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY); };
    el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w);
  }, [zoomAt]);

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      gesture.current = { d0: Math.hypot(a.x - b.x, a.y - b.y), s0: tr.current.s, t0: tr.current, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      pan.current = null;
    } else { pan.current = { sx: e.clientX, sy: e.clientY, t0: tr.current, moved: false }; setDragging(true); }
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2 && gesture.current) {
      const [a, b] = [...pts.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const g = gesture.current;
      zoomAt(g.s0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0), (a.x + b.x) / 2, (a.y + b.y) / 2, g.t0);
    } else if (pan.current) {
      const p = pan.current, dx = e.clientX - p.sx, dy = e.clientY - p.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) p.moved = true;
      const n = { s: p.t0.s, x: p.t0.x + dx, y: p.t0.y + dy };
      setT(n.s > 1 ? bounded(n) : n); // at 1x the image follows the finger (swipe), no bounds
    }
  };
  const up = (e: React.PointerEvent) => {
    const wasPan = pan.current;
    pts.current.delete(e.pointerId);
    if (pts.current.size < 2) gesture.current = null;
    if (pts.current.size === 0) {
      setDragging(false); pan.current = null;
      if (wasPan) {
        const dx = e.clientX - wasPan.sx, dy = e.clientY - wasPan.sy;
        if (tr.current.s <= 1) {
          if (dy > 110 && Math.abs(dy) > Math.abs(dx)) return onClose();
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { setT({ s: 1, x: 0, y: 0 }); return go(dx < 0 ? 1 : -1); }
          setT({ s: 1, x: 0, y: 0 });
        }
        if (!wasPan.moved) { // tap: detect double tap / double click
          const now = performance.now(), l = lastTap.current;
          if (now - l.time < 300 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 30) {
            if (tr.current.s > 1.05) setT({ s: 1, x: 0, y: 0 }); else zoomAt(DOUBLE, e.clientX, e.clientY);
            lastTap.current = { time: 0, x: 0, y: 0 };
          } else lastTap.current = { time: now, x: e.clientX, y: e.clientY };
        }
      }
    } else if (pts.current.size === 1) { const [p] = [...pts.current.values()]; pan.current = { sx: p!.x, sy: p!.y, t0: tr.current, moved: true }; }
  };

  const src = full(im);
  return (
    <Portal>
      <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`${title} photo viewer`} tabIndex={-1}
        className="fixed inset-0 z-[95] flex flex-col bg-ink text-bone outline-none"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        <div className="flex shrink-0 items-center justify-between px-4 py-3">
          <p className="label-caps text-bone/70" aria-live="polite">{index + 1} / {images.length}</p>
          <div className="flex items-center gap-1">
            <button onClick={() => zoomCenter(1 / 1.5)} aria-label="Zoom out" disabled={t.s <= MIN} className="tap grid place-items-center rounded-full hover:bg-bone/10 disabled:opacity-30"><Minus size={20} /></button>
            <span className="w-12 text-center text-xs tabular-nums text-bone/70">{Math.round(t.s * 100)}%</span>
            <button onClick={() => zoomCenter(1.5)} aria-label="Zoom in" disabled={t.s >= MAX} className="tap grid place-items-center rounded-full hover:bg-bone/10 disabled:opacity-30"><Plus size={20} /></button>
            <button onClick={onClose} aria-label="Close viewer" data-autofocus className="tap ml-2 grid place-items-center rounded-full hover:bg-bone/10"><X size={22} /></button>
          </div>
        </div>

        <div ref={stage} data-lenis-prevent className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          style={{ cursor: t.s > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in' }}>
          <div className="absolute inset-0 grid place-items-center">
            <div className={cn('relative max-h-full max-w-full', !dragging && 'transition-transform duration-200 ease-out')} style={{ transform: `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.s})`, aspectRatio: `${im.width}/${im.height}`, height: '100%', willChange: 'transform' }}>
              {im.blurDataURL && <img aria-hidden alt="" src={im.blurDataURL} className={cn('absolute inset-0 size-full blur-lg transition-opacity duration-300', loaded && 'opacity-0')} draggable={false} />}
              <img key={src} src={src} alt={im.alt ?? title} draggable={false} onLoad={() => setLoaded(true)} className={cn('absolute inset-0 size-full object-contain transition-opacity duration-300', !loaded && 'opacity-0')} />
            </div>
          </div>
          {images.length > 1 && (
            <>
              <button onClick={() => go(-1)} aria-label="Previous photo" onPointerDown={(e) => e.stopPropagation()} className="tap absolute left-2 top-1/2 hidden -translate-y-1/2 place-items-center rounded-full bg-ink/60 hover:bg-ink md:grid"><ChevronLeft size={26} /></button>
              <button onClick={() => go(1)} aria-label="Next photo" onPointerDown={(e) => e.stopPropagation()} className="tap absolute right-2 top-1/2 hidden -translate-y-1/2 place-items-center rounded-full bg-ink/60 hover:bg-ink md:grid"><ChevronRight size={26} /></button>
            </>
          )}
        </div>

        <div className="pb-safe flex shrink-0 items-center justify-center gap-2 overflow-x-auto px-4 py-3" role="tablist" aria-label="Photos">
          {images.map((m, i) => {
            const f = [...m.files].sort((a, b) => a.width - b.width)[0]!;
            return (
              <button key={i} role="tab" aria-selected={i === index} aria-label={`Photo ${i + 1}`} onClick={() => onIndex(i)}
                className={cn('h-16 w-14 shrink-0 overflow-hidden rounded-xs border transition-opacity', i === index ? 'border-brass opacity-100' : 'border-transparent opacity-55 hover:opacity-90')}>
                <img src={assetUrl(f.webp)} alt="" className="size-full object-cover" draggable={false} />
              </button>
            );
          })}
        </div>
        <p className="sr-only">Scroll or pinch to zoom, double-tap to zoom in, drag to pan, arrow keys to change photo, Escape to close.</p>
      </motion.div>
    </Portal>
  );
}

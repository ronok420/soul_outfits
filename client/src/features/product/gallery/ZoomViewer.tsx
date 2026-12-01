import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Maximize2 } from 'lucide-react';
import { Pic } from '@/shared/ui/Pic';
import { assetUrl } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';
import { useIsDesktop } from '@/shared/hooks/useMediaQuery';
import type { ProductImage } from '@/features/catalog/types';
import { Lightbox } from './Lightbox';
import { useFlipIn } from '../flip';
import { GALLERY_SIZES } from '../preload';

const ZOOM = 2.5;
interface Props { images: ProductImage[]; title: string; index: number; onIndex: (i: number) => void; ratio?: string; flipSlug?: string }

/** Desktop: inner hover-zoom lens at 2.5x that follows the cursor; click opens the fullscreen Lightbox. Mobile: swipe + tap to open. */
export function ZoomViewer({ images, title, index, onIndex, ratio = '4/5', flipSlug }: Props) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [zLoaded, setZLoaded] = useState<string | null>(null);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const box = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const im = images[index] ?? images[0];
  const big = im ? assetUrl([...im.files].sort((a, b) => b.width - a.width)[0]!.webp) : '';
  useEffect(() => { setHover(false); }, [index]);
  useFlipIn(box, flipSlug ?? '');

  if (!im) return <div className="skeleton rounded-xs" style={{ aspectRatio: ratio }} />;
  const onMove = (e: React.PointerEvent) => {
    if (!desktop || e.pointerType !== 'mouse') return;
    const r = box.current!.getBoundingClientRect();
    setOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  const next = (d: number) => onIndex((index + d + images.length) % images.length);

  return (
    <div>
      <div ref={box} className={cn('relative overflow-hidden rounded-xs bg-surface', desktop ? 'cursor-zoom-in' : '')} style={{ aspectRatio: ratio }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && desktop && setHover(true)} onPointerLeave={() => setHover(false)} onPointerMove={onMove}
        onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => {
          const s = swipe.current; swipe.current = null; if (!s) return;
          const dx = e.clientX - s.x, dy = e.clientY - s.y;
          if (e.pointerType !== 'mouse' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && images.length > 1) next(dx < 0 ? 1 : -1);
          else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) setOpen(true);
        }}
        data-cursor="Zoom" role="button" tabIndex={0} aria-label={`Open ${title} photo viewer`}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(true))}>
        <Pic image={im} ratio={ratio} sizes={GALLERY_SIZES} placeholderSizes="(min-width:1024px) 300px, 70vw" eager className="absolute inset-0" />
        {desktop && hover && (
          <img src={big} alt="" aria-hidden draggable={false} onLoad={() => setZLoaded(big)}
            className="pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-200"
            style={{ transform: `scale(${ZOOM})`, transformOrigin: `${origin.x}% ${origin.y}%`, opacity: zLoaded === big ? 1 : 0 }} />
        )}
        <span className="pointer-events-none absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-paper/90 text-ink"><Maximize2 size={15} /></span>
        {images.length > 1 && !desktop && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((_, i) => <span key={i} className={cn('h-1 rounded-full bg-paper transition-all', i === index ? 'w-5' : 'w-1.5 opacity-60')} />)}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 hidden gap-2 lg:flex" role="tablist" aria-label="Product photos">
          {images.map((m, i) => (
            <button key={i} role="tab" aria-selected={i === index} aria-label={`Show photo ${i + 1}`} onClick={() => onIndex(i)}
              className={cn('w-20 overflow-hidden rounded-xs border-2 transition-colors', i === index ? 'border-fg' : 'border-transparent opacity-70 hover:opacity-100')}>
              <Pic image={m} ratio="4/5" sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <AnimatePresence>{open && <Lightbox images={images} index={index} onIndex={onIndex} onClose={() => setOpen(false)} title={title} />}</AnimatePresence>
    </div>
  );
}

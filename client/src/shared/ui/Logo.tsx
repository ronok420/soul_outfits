import { cn } from '../lib/cn';

const RATIO = 640 / 250; // logo-sm.png is 640x250 (transparent, gold 3D lettering: place it on dark surfaces)
/** The official Soul Outfits logo, background removed. Its gold lettering needs a dark surface. Sized by height. */
export function Logo({ className, height = 44 }: { className?: string; height?: number }) {
  return (
    <picture>
      <source srcSet="/logo-sm.webp" type="image/webp" />
      <img src="/logo-sm.png" alt="Soul Outfits" width={Math.round(height * RATIO)} height={height} className={cn('block drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]', className)} style={{ height, width: 'auto' }} />
    </picture>
  );
}

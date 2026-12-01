import { useState } from 'react';
import { assetUrl } from '../lib/apiClient';
import { cn } from '../lib/cn';
import type { ProductImage } from '@/features/catalog/types';

interface Props {
  image?: ProductImage; sizes?: string; className?: string; imgClassName?: string; eager?: boolean;
  /** CSS aspect ratio e.g. "4/5". Set to prevent layout shift. */
  ratio?: string; fit?: 'cover' | 'contain'; alt?: string; onLoaded?: () => void; minWidth?: number;
  /** Show a small, probably already cached version of this photo (same sizes hint as where it was seen before) while the full one loads. */
  placeholderSizes?: string;
}
/** Responsive AVIF/WebP picture with blur-up placeholder and fixed aspect ratio. Never filters the photo. */
export function Pic({ image, sizes = '100vw', className, imgClassName, eager, ratio, fit = 'cover', alt, onLoaded, minWidth, placeholderSizes }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [lowLoaded, setLowLoaded] = useState(false);
  if (!image) return <div className={cn('skeleton', className)} style={{ aspectRatio: ratio }} />;
  const files = [...image.files].filter((f) => !minWidth || f.width >= minWidth).sort((a, b) => a.width - b.width);
  const use = files.length ? files : image.files;
  const set = (k: 'avif' | 'webp') => use.map((f) => `${assetUrl(f[k])} ${f.width}w`).join(', ');
  const largest = use[use.length - 1]!;
  const r = ratio ?? (image.width && image.height ? `${image.width}/${image.height}` : undefined);
  return (
    <div className={cn('relative overflow-hidden bg-surface', className)} style={{ aspectRatio: r }}>
      {image.blurDataURL && <img aria-hidden src={image.blurDataURL} alt="" className={cn('absolute inset-0 size-full scale-110 blur-xl transition-opacity duration-500', fit === 'contain' ? 'object-contain' : 'object-cover', loaded && 'opacity-0')} />}
      {placeholderSizes && (
        <picture aria-hidden>
          <source type="image/avif" srcSet={set('avif')} sizes={placeholderSizes} />
          <source type="image/webp" srcSet={set('webp')} sizes={placeholderSizes} />
          <img alt="" src={assetUrl(use[0]!.webp)} srcSet={set('webp')} sizes={placeholderSizes} decoding="async" onLoad={() => setLowLoaded(true)} ref={(el) => { if (el?.complete && el.naturalWidth) setLowLoaded(true); }}
            className={cn('absolute inset-0 size-full transition-opacity duration-200', fit === 'contain' ? 'object-contain' : 'object-cover', (!lowLoaded || loaded) && 'opacity-0', imgClassName)} />
        </picture>
      )}
      <picture>
        <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
        <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
        <img
          src={assetUrl(largest.webp)} srcSet={set('webp')} sizes={sizes} alt={alt ?? image.alt ?? ''}
          width={image.width} height={image.height} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => { setLoaded(true); onLoaded?.(); }} ref={(el) => { if (el?.complete && el.naturalWidth) setLoaded(true); }}
          className={cn('absolute inset-0 size-full transition-opacity duration-500', fit === 'contain' ? 'object-contain' : 'object-cover', !loaded && 'opacity-0', imgClassName)}
        />
      </picture>
    </div>
  );
}

/** Mirror reflection of the bottom of a photo: a flipped, faded copy. Decorative (aria-hidden). */
export function ReflectImg({ image, className, depth = 0.42 }: { image?: ProductImage; className?: string; depth?: number }) {
  if (!image) return null;
  const f = [...image.files].sort((a, b) => a.width - b.width).find((x) => x.width >= 480) ?? image.files[0]!;
  const r = image.width && image.height ? image.width / image.height : 0.8;
  return (
    <div aria-hidden className={cn('pointer-events-none relative w-full overflow-hidden reflect-fade', className)} style={{ aspectRatio: String(r / depth) }}>
      <picture>
        <source type="image/avif" srcSet={assetUrl(f.avif)} />
        <img src={assetUrl(f.webp)} alt="" loading="lazy" decoding="async" className="block w-full" style={{ transform: 'scaleY(-1)' }} />
      </picture>
    </div>
  );
}

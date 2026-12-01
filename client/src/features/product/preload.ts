import { assetUrl } from '@/shared/lib/apiClient';
import type { ProductImage } from '@/features/catalog/types';

let p: Promise<unknown> | undefined;
/** Warm the product page chunk so card -> product navigation is instant (needed for the shared-image transition). */
export const preloadProduct = () => (p ??= import('./ProductPage'));

/** Must match the `sizes` ZoomViewer gives the main photo, so the browser fetches the very same file it will need. */
export const GALLERY_SIZES = '(min-width:1024px) 55vw, 100vw';
const done = new Set<string>();
/**
 * Start downloading the product page's main photo (AVIF where supported, same srcset + sizes as the page)
 * the moment someone hovers or presses a card/hanger, so it is already cached when the page opens.
 */
export function preloadGalleryImage(img?: ProductImage) {
  if (!img || typeof document === 'undefined') return;
  const key = img.files[0]?.avif ?? '';
  if (!key || done.has(key)) return;
  done.add(key);
  const files = [...img.files].sort((a, b) => a.width - b.width);
  const link = document.createElement('link');
  link.rel = 'preload'; link.as = 'image'; link.type = 'image/avif';
  link.setAttribute('imagesrcset', files.map((f) => `${assetUrl(f.avif)} ${f.width}w`).join(', '));
  link.setAttribute('imagesizes', GALLERY_SIZES);
  document.head.appendChild(link);
}

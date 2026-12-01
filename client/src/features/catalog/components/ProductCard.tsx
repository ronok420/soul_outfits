import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Pic } from '@/shared/ui/Pic';
import { Tilt } from '@/shared/ui/motion';
import { Badge, Swatch, toast } from '@/shared/ui';
import { formatPrice } from '@/shared/lib/formatPrice';
import { cn } from '@/shared/lib/cn';
import { useCart } from '@/features/cart/store';
import { useWishlist } from '@/features/wishlist/store';
import { liveImages, mainImage, totalStock } from '../api';
import { markFlip } from '@/features/product/flip';
import { preloadGalleryImage, preloadProduct } from '@/features/product/preload';
import type { Product } from '../types';

interface Props { product: Product; priority?: boolean; className?: string; ratio?: string; index?: number; level?: 2 | 3 }

export function ProductCard({ product: p, priority, className, ratio = '4/5', index, level = 3 }: Props) {
  const H = level === 2 ? 'h2' : 'h3';
  const [vi, setVi] = useState(0);
  const [hot, setHot] = useState(false); // the on-body photo is only downloaded once the card is hovered/focused
  const imgBox = useRef<HTMLDivElement>(null);
  const v = p.variants[vi] ?? p.variants[0];
  const main = mainImage(v);
  const live = liveImages(v)[0];
  const add = useCart((s) => s.add);
  const wished = useWishlist((s) => s.slugs.includes(p.slug));
  const toggleWish = useWishlist((s) => s.toggle);
  const stock = totalStock(p);
  const sold = stock === 0;
  const low = !sold && stock <= 5;
  const quickAdd = (size: string) => {
    if (!v) return;
    add({ productId: p._id, slug: p.slug, name: p.name, color: v.colorName, colorHex: v.colorHex, size, unitPrice: p.basePrice, quantity: 1, image: main?.files.find((f) => f.width >= 480)?.webp ?? main?.files[0]?.webp });
    toast(`${p.name} (${size}) added`);
  };
  return (
    <article className={cn('group relative', className)} onPointerEnter={() => setHot(true)} onFocus={() => setHot(true)}>
      <Tilt max={5} className="relative">
        <Link to={`/product/${p.slug}`} state={{ vi }} className="block" aria-label={p.name} data-cursor="View" onPointerEnter={() => { preloadProduct(); preloadGalleryImage(main); }} onPointerDown={() => preloadGalleryImage(main)} onFocus={() => { preloadProduct(); preloadGalleryImage(main); }} onClick={() => markFlip(p.slug, imgBox.current)}>
          <div ref={imgBox} className="mirror-edge sheen relative overflow-hidden rounded-md bg-surface" style={{ aspectRatio: ratio }}>
            <Pic image={main} ratio={ratio} sizes="(min-width:1024px) 25vw, 50vw" eager={priority} className="absolute inset-0" />
            {live && hot && <Pic image={live} ratio={ratio} sizes="(min-width:1024px) 25vw, 50vw" className="absolute inset-0 hidden opacity-0 transition-opacity duration-500 [@media(hover:hover)]:block [@media(hover:hover)]:group-hover:opacity-100" />}
          </div>
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 flex gap-1.5">
          {p.isNewArrival && <Badge tone="dark">New</Badge>}
          {low && <Badge tone="sale">Only {stock} left</Badge>}
          {sold && <Badge tone="dark">Sold out</Badge>}
        </div>
        <button onClick={() => { toggleWish(p.slug); }} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          className="tap absolute right-1 top-1 grid place-items-center rounded-full text-ink"><span className="grid size-8 place-items-center rounded-full bg-paper/90"><Heart size={16} className={wished ? 'fill-oxblood text-oxblood' : ''} /></span></button>
        {!sold && v && (
          <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-paper/95 p-2 text-ink transition-transform duration-300 [@media(hover:hover)]:block [@media(hover:hover)]:group-focus-within:translate-y-0 [@media(hover:hover)]:group-hover:translate-y-0">
            <p className="label-caps mb-1.5 text-center text-[0.625rem] text-ink/60">Quick add</p>
            <div className="flex justify-center gap-1.5">
              {v.sizes.map((s) => (
                <button key={s.size} disabled={s.stock === 0} onClick={() => quickAdd(s.size)} aria-label={`Add size ${s.size}`}
                  className="h-9 min-w-11 rounded-xs border border-ink/25 px-2 text-xs font-semibold transition-colors hover:bg-ink hover:text-bone disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through">{s.size}</button>
              ))}
            </div>
          </div>
        )}
      </Tilt>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {index !== undefined && <span className="label-caps mb-1 block text-muted">{String(index + 1).padStart(2, '0')}</span>}
          <H className="font-sans text-[0.9375rem] font-semibold leading-tight tracking-normal"><Link to={`/product/${p.slug}`}>{p.name}</Link></H>
          <div className="-ml-2.5 flex">{p.variants.map((x, i) => <Swatch key={x._id} size="sm" hex={x.colorHex} name={x.colorName} selected={i === vi} onClick={() => setVi(i)} />)}</div>
        </div>
        <p className="shrink-0 text-[0.9375rem] font-semibold">
          {formatPrice(p.basePrice)}{p.compareAtPrice ? <s className="ml-1.5 text-xs font-normal text-muted">{formatPrice(p.compareAtPrice)}</s> : null}
        </p>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ ratio = '4/5' }: { ratio?: string }) {
  return <div><div className="skeleton rounded-xs" style={{ aspectRatio: ratio }} /><div className="skeleton mt-3 h-4 w-2/3 rounded-xs" /><div className="skeleton mt-2 h-4 w-1/4 rounded-xs" /></div>;
}

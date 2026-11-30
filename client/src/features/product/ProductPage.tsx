import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Minus, Plus, Ruler, Share2, MessageCircle } from 'lucide-react';
import { Magnetic } from '@/shared/ui/motion';
import { Badge, Button, Dialog, ErrorState, Skeleton, Swatch, toast } from '@/shared/ui';
import { formatPrice } from '@/shared/lib/formatPrice';
import { assetUrl } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';
import { useSettings } from '@/shared/hooks/useSettings';
import { useSeo } from '@/shared/hooks/useSeo';
import { categoryOf, liveImages, mainImage, useProduct } from '@/features/catalog/api';
import { ProductCard } from '@/features/catalog/components/ProductCard';
import { useCart, MAX_QTY } from '@/features/cart/store';
import { useRecentlyViewed, useWishlist } from '@/features/wishlist/store';
import { ZoomViewer } from './gallery/ZoomViewer';
import { FitFinder } from './FitFinder';
import { SizeGuide } from './SizeGuide';

const Acc = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => (
  <details open={open} className="hairline-b group py-4"><summary className="label-caps flex cursor-pointer list-none items-center justify-between marker:hidden">{title}<Plus size={16} className="transition-transform group-open:rotate-45" /></summary><div className="pt-3 text-[0.9375rem] leading-relaxed text-muted">{children}</div></details>
);

export default function ProductPage() {
  const { slug } = useParams();
  const loc = useLocation();
  const { data: p, isLoading, isError, refetch } = useProduct(slug);
  const { data: settings } = useSettings();
  const [vi, setVi] = useState(0);
  const [mode, setMode] = useState<'studio' | 'body'>('studio');
  const [idx, setIdx] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState<false | 'chart' | 'fit'>(false);
  const [shake, setShake] = useState(0);
  const add = useCart((s) => s.add);
  const wished = useWishlist((s) => (p ? s.slugs.includes(p.slug) : false));
  const toggleWish = useWishlist((s) => s.toggle);
  const pushRecent = useRecentlyViewed((s) => s.push);

  useEffect(() => { if (p) pushRecent(p.slug); }, [p?.slug]);
  useEffect(() => { setVi((loc.state as { vi?: number } | null)?.vi ?? 0); setMode('studio'); setIdx(0); setSize(null); setQty(1); }, [slug]);

  const v = p?.variants[vi] ?? p?.variants[0];
  const studio = useMemo(() => { const m = mainImage(v); return m ? [m] : []; }, [v]);
  const body = useMemo(() => liveImages(v), [v]);
  const images = mode === 'body' && body.length ? body : studio.length ? studio : body;
  const stockOf = (s: string) => v?.sizes.find((x) => x.size === s)?.stock ?? 0;
  const selStock = size ? stockOf(size) : 0;

  const cat = p ? categoryOf(p) : null;
  const og = mainImage(v)?.files.at(-1)?.webp;
  useSeo({
    title: p?.name ?? 'Product', description: p ? `${p.name}. ${p.description || cat?.name + ' from Soul Outfits.'} Cash on delivery.` : undefined, image: og ? assetUrl(og) : undefined,
    jsonLd: p && {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || p.name, image: og ? [assetUrl(og)] : undefined,
      brand: { '@type': 'Brand', name: 'Soul Outfits' }, category: cat?.name,
      offers: { '@type': 'Offer', priceCurrency: 'BDT', price: p.basePrice, availability: p.variants.some((x) => x.sizes.some((s) => s.stock > 0)) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: location.href },
    },
  });

  if (isError) return <ErrorState title="Could not find this piece." onRetry={() => refetch()} />;
  if (isLoading || !p || !v) {
    return <div className="mx-auto grid max-w-[1500px] gap-10 px-4 py-10 lg:grid-cols-[1.2fr_1fr] lg:px-10"><Skeleton className="aspect-[4/5]" /><div className="grid content-start gap-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-6 w-28" /></div></div>;
  }

  const addToCart = () => {
    if (!size) { setShake((n) => n + 1); toast('Choose a size first', { tone: 'error' }); document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (selStock < 1) return;
    const m = mainImage(v);
    add({ productId: p._id, slug: p.slug, name: p.name, color: v.colorName, colorHex: v.colorHex, size, unitPrice: p.basePrice, quantity: Math.min(qty, selStock), image: m?.files.find((f) => f.width >= 480)?.webp ?? m?.files[0]?.webp });
  };
  const wa = settings?.whatsappNumber?.replace(/\D/g, '');
  const waLink = wa ? `https://wa.me/${wa.startsWith('0') ? '88' + wa : wa}?text=${encodeURIComponent(`Hi Soul Outfits, I'd like to order:\n${p.name}\nColour: ${v.colorName}\nSize: ${size ?? '(to confirm)'}\nQty: ${qty}\n${location.href}`)}` : null;
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: p.name, url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('Link copied'); } } catch { /* cancelled */ }
  };
  const lowNote = size && selStock > 0 && selStock <= 5 ? `Only ${selStock} left` : null;
  const others = (p.related ?? []).slice(0, 3);

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-28 pt-6 lg:px-10 lg:pb-0 lg:pt-10">
      <nav aria-label="Breadcrumb" className="label-caps mb-6 flex gap-2 text-muted"><Link to="/shop" className="hover:text-fg">Shop</Link>{cat && <><span>/</span><Link to={`/shop?category=${cat.slug}`} className="hover:text-fg">{cat.name}</Link></>}</nav>
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <div>
          <div className="mb-4 inline-flex rounded-xs border border-fg/25 p-0.5" role="group" aria-label="Photo type">
            {([['studio', 'Studio'], ['body', 'On body']] as const).map(([k, l]) => (
              <button key={k} aria-pressed={mode === k} disabled={k === 'body' && !body.length} onClick={() => { setMode(k); setIdx(0); }}
                className={cn('label-caps tap rounded-[2px] px-4 transition-colors disabled:opacity-35', mode === k ? 'bg-fg text-bg' : 'text-muted hover:text-fg')}>{l}</button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${v._id}-${mode}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
              <ZoomViewer flipSlug={p.slug} images={images} title={`${p.name}, ${v.colorName}`} index={Math.min(idx, images.length - 1)} onIndex={setIdx} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">{p.isNewArrival && <Badge tone="dark">New</Badge>}{p.compareAtPrice ? <Badge tone="sale">Sale</Badge> : null}</div>
          <h1 className="display-lg mt-3">{p.name}</h1>
          <p className="mt-4 text-2xl font-semibold tabular-nums">{formatPrice(p.basePrice * qty)}{p.compareAtPrice ? <s className="ml-3 text-base font-normal text-muted">{formatPrice(p.compareAtPrice * qty)}</s> : null}
            {qty > 1 && <span className="ml-3 text-sm font-normal text-muted">{formatPrice(p.basePrice)} each</span>}</p>
          {p.description && <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-muted">{p.description}</p>}

          <div className="mt-8">
            <p className="label-caps text-muted">Colour: <span className="text-fg">{v.colorName}</span></p>
            <div className="-ml-2 mt-1 flex flex-wrap">{p.variants.map((x, i) => <Swatch key={x._id} hex={x.colorHex} name={x.colorName} selected={i === vi} onClick={() => { setVi(i); setIdx(0); setSize(null); }} />)}</div>
          </div>

          <div id="size-picker" className="mt-6">
            <div className="flex items-center justify-between"><p className="label-caps text-muted">Size{size && <>: <span className="text-fg">{size}</span></>}</p>
              <div className="flex gap-4"><button onClick={() => setGuide('fit')} className="label-caps text-accent underline underline-offset-4">Fit finder</button><button onClick={() => setGuide('chart')} className="label-caps inline-flex items-center gap-1.5 text-accent underline underline-offset-4"><Ruler size={13} />Size guide</button></div></div>
            <motion.div key={shake} animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.4 }} className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
              {v.sizes.map((s) => (
                <button key={s.size} role="radio" aria-checked={size === s.size} disabled={s.stock === 0} onClick={() => setSize(s.size)}
                  className={cn('tap relative h-12 min-w-14 rounded-xs border px-4 text-sm font-semibold transition-colors', size === s.size ? 'border-fg bg-fg text-bg' : 'border-fg/25 hover:border-fg', s.stock === 0 && 'cursor-not-allowed border-fg/10 text-muted line-through opacity-60 hover:border-fg/10')}>
                  {s.size}{s.stock === 0 && <span className="sr-only"> (sold out)</span>}
                </button>
              ))}
            </motion.div>
            <p className="mt-2 h-5 text-sm font-semibold text-danger" aria-live="polite">{lowNote}</p>
          </div>

          <div className="mt-4 hidden items-center gap-4 lg:flex">
            <div className="inline-flex items-center rounded-xs border border-fg/25" role="group" aria-label="Quantity">
              <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="tap grid place-items-center disabled:opacity-35"><Minus size={16} /></button>
              <span className="w-10 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
              <button aria-label="Increase quantity" disabled={qty >= Math.min(MAX_QTY, size ? selStock : MAX_QTY)} onClick={() => setQty((q) => q + 1)} className="tap grid place-items-center disabled:opacity-35"><Plus size={16} /></button>
            </div>
            <Magnetic className="min-w-0 flex-1"><Button variant="brass" size="lg" full onClick={addToCart} disabled={!!size && selStock < 1}>{size && selStock < 1 ? 'Sold out' : `Add to cart · ${formatPrice(p.basePrice * qty)}`}</Button></Magnetic>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {waLink && <a href={waLink} target="_blank" rel="noreferrer" className="label-caps tap inline-flex flex-1 items-center justify-center gap-2 rounded-xs border border-fg/30 px-4 hover:border-fg"><MessageCircle size={16} />Order on WhatsApp</a>}
            <button onClick={() => toggleWish(p.slug)} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} className="tap grid w-12 place-items-center rounded-xs border border-fg/30 hover:border-fg"><Heart size={18} className={wished ? 'fill-oxblood text-oxblood' : ''} /></button>
            <button onClick={share} aria-label="Share" className="tap grid w-12 place-items-center rounded-xs border border-fg/30 hover:border-fg"><Share2 size={18} /></button>
          </div>
          <p className="mt-4 text-sm text-muted">Cash on delivery. Pay when it arrives. Delivery ৳{settings?.deliveryCharges.insideDhaka ?? 70} inside Dhaka, ৳{settings?.deliveryCharges.outsideDhaka ?? 130} outside.</p>

          <div className="hairline-t mt-8">
            {(p.fabric || p.fit) && <Acc title="Fabric & fit" open>{p.fabric}{p.fabric && p.fit && <br />}{p.fit && <>Fit: {p.fit}</>}</Acc>}
            <Acc title="Care">{p.careInstructions || 'Machine wash cold. Do not bleach. Dry in shade.'}</Acc>
            <Acc title="Delivery & exchange">Nationwide cash on delivery. Check the product at the door. Easy exchange if the size is wrong.</Acc>
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <section className="mt-28" aria-labelledby="ctl">
          <div className="hairline-b mb-8 flex items-baseline gap-4 pb-4"><span className="numeral text-4xl text-accent">02</span><h2 id="ctl" className="label-caps">Complete the look</h2></div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{others.map((o) => <ProductCard key={o._id} product={o} />)}</div>
        </section>
      )}

      {/* Mobile sticky bar */}
      <div className="pb-safe fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="inline-flex shrink-0 items-center rounded-xs border border-fg/25">
          <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="tap grid place-items-center disabled:opacity-35"><Minus size={15} /></button>
          <span className="w-7 text-center text-sm font-semibold tabular-nums">{qty}</span>
          <button aria-label="Increase quantity" disabled={qty >= Math.min(MAX_QTY, size ? selStock : MAX_QTY)} onClick={() => setQty((q) => q + 1)} className="tap grid place-items-center disabled:opacity-35"><Plus size={15} /></button>
        </div>
        <Button variant="brass" full onClick={addToCart} disabled={!!size && selStock < 1}>{size && selStock < 1 ? 'Sold out' : `Add to cart · ${formatPrice(p.basePrice * qty)}`}</Button>
      </div>

      <Dialog open={guide === 'chart'} onClose={() => setGuide(false)} title="Size guide"><SizeGuide chart={settings?.sizeChart ?? []} /></Dialog>
      <Dialog open={guide === 'fit'} onClose={() => setGuide(false)} title="Fit finder">
        <FitFinder rules={settings?.fitFinderRules ?? []} sizes={settings?.sizes ?? []} available={(s) => stockOf(s) > 0} onPick={(s) => { setSize(s); setGuide(false); }} />
      </Dialog>
    </div>
  );
}

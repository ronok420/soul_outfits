import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Banknote, Camera, Repeat2, Truck } from 'lucide-react';
import { Button, Skeleton } from '@/shared/ui';
import { Pic } from '@/shared/ui/Pic';
import { Magnetic, Reveal, Settle, SplitLines } from '@/shared/ui/motion';
import { preloadProduct } from '@/features/product/preload';
import { useSeo } from '@/shared/hooks/useSeo';
import { useSettings } from '@/shared/hooks/useSettings';
import { assetUrl } from '@/shared/lib/apiClient';
import { liveImages, mainImage, useAllProducts, useCategories } from '@/features/catalog/api';
import { ProductCard } from '@/features/catalog/components/ProductCard';
import { useRecentlyViewed } from '@/features/wishlist/store';
import { DragScroll } from './DragScroll';

const trust = [
  { i: Banknote, t: 'Cash on delivery', d: 'Pay when it arrives' }, { i: Truck, t: 'Nationwide delivery', d: 'All 64 districts' },
  { i: Repeat2, t: 'Easy exchange', d: 'Wrong size? We swap it' }, { i: Camera, t: 'Real photos', d: 'Shot on real people, true colour' },
];

export default function HomePage() {
  useSeo({ title: 'Soul Outfits — Premium menswear from Bangladesh', description: 'Heavyweight sweatshirts and brushed checks. Made for the man who doesn’t need to shout. Cash on delivery across Bangladesh.' });
  const { data: products, isLoading } = useAllProducts();
  const { data: cats } = useCategories();
  const { data: settings } = useSettings();
  const slide = settings?.heroSlides?.[0];
  const recent = useRecentlyViewed((s) => s.slugs);
  useEffect(() => { const t = setTimeout(preloadProduct, 1200); return () => clearTimeout(t); }, []);

  const looks = useMemo(() => (products ?? []).flatMap((p) => p.variants.flatMap((v) => liveImages(v).map((img) => ({ p, v, img })))), [products]);
  const hero = useMemo(() => looks.find((l) => l.p.slug === 'zipper-sweatshirt' && l.v.colorName === 'Black' && l.img.order === 2) ?? looks[0], [looks]);
  const lookbook = looks.slice(0, 9);
  const newIn = (products ?? []).filter((p) => p.isNewArrival);
  const recentProducts = recent.map((s) => products?.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 4);

  return (
    <>
      {/* HERO: split light / dark */}
      <section className="relative grid lg:min-h-[calc(100dvh-6.5rem)] lg:grid-cols-[1.05fr_1fr]" aria-label="Introduction">
        <div className="relative z-10 flex flex-col gap-8 px-4 pb-10 pt-8 sm:px-8 sm:pt-12 md:gap-10 lg:justify-between lg:gap-0 lg:px-10 lg:pb-14 lg:pt-16">
          <p className="label-caps text-muted">Soul Outfits &nbsp;/&nbsp; Menswear, Dhaka</p>
          <div className="py-2 lg:py-0">
            <SplitLines className="display-xl hero-title" lines={['Made for', 'the man who', <><em className="text-accent">doesn't</em> need</>, 'to shout.']} />
          </div>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between lg:max-w-md lg:flex-col lg:items-start">
            <p className="max-w-xs text-[1.0625rem] leading-relaxed text-muted">Heavyweight sweatshirts and brushed checks. Cut clean, built to last. Pay when it arrives.</p>
            <Magnetic><Link to="/shop"><Button size="lg" variant="primary">Shop the collection</Button></Link></Magnetic>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-ink sm:aspect-[5/4] md:aspect-[4/3] lg:aspect-auto">
          {slide?.image ? (
            <Link to={slide.link || '/shop'} aria-label={slide.headline} className="absolute inset-0 block" data-cursor="View"><Settle className="size-full"><img src={assetUrl(slide.image)} alt={slide.headline} className="size-full object-cover object-[50%_30%]" fetchPriority="high" /></Settle></Link>
          ) : hero ? (
            <Link to={`/product/${hero.p.slug}`} aria-label={`${hero.p.name}, shop this look`} className="absolute inset-0 block" data-cursor="View" onPointerEnter={preloadProduct}>
              <Settle className="size-full"><Pic image={hero.img} ratio="4/5" eager sizes="(min-width:1024px) 50vw, 100vw" fit="cover" className="size-full" imgClassName="object-[50%_30%]" /></Settle>
            </Link>
          ) : <Skeleton className="absolute inset-0 rounded-none" />}
          <div className="pointer-events-none absolute bottom-4 left-4 rounded-xs bg-ink/85 px-3 py-2 text-bone lg:bottom-8 lg:left-8"><p className="label-caps text-[0.625rem] text-stone">Now wearing</p><p className="text-sm font-semibold">{slide?.image ? slide.headline : `${hero?.p.name} · ${hero?.v.colorName}`}</p></div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-[1500px] px-4 pt-28 lg:px-10 lg:pt-40" aria-labelledby="cats">
        <div className="hairline-b mb-10 flex items-baseline justify-between pb-4"><h2 id="cats" className="label-caps">Three ways in</h2><Link to="/shop" className="label-caps text-accent underline underline-offset-4">All pieces</Link></div>
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
          {(cats ?? []).slice(0, 3).map((c, i) => {
            const p = products?.find((x) => typeof x.category !== 'string' && x.category.slug === c.slug);
            const img = mainImage(p?.variants[0]);
            const layout = ['lg:col-span-7 lg:row-span-2', 'lg:col-span-5', 'lg:col-span-5 lg:col-start-8'][i];
            return (
              <Reveal key={c._id} className={layout} delay={i * 0.12}><Link to={`/shop?category=${c.slug}`} className="group relative block overflow-hidden rounded-xs bg-surface" data-cursor="View">
                <Pic image={img} ratio={i === 0 ? '4/5' : '5/4'} sizes="(min-width:1024px) 50vw, 100vw" className="size-full transition-transform duration-700 group-hover:scale-[1.03]" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/80 to-transparent p-5 text-bone">
                  <div><span className="numeral text-5xl text-brass">{String(i + 1).padStart(2, '0')}</span><h3 className="display-md mt-1">{c.name}</h3></div>
                  <ArrowUpRight className="mb-1 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
              </Link></Reveal>
            );
          })}
        </div>
      </section>

      {/* NEW IN */}
      {newIn.length > 0 && (
        <section className="mt-28 lg:mt-40" aria-labelledby="newin">
          <div className="mx-auto flex max-w-[1500px] items-end justify-between px-4 pb-8 lg:px-10"><div><p className="label-caps text-muted">Just landed</p><h2 id="newin" className="display-lg mt-2">New in</h2></div><p className="label-caps hidden text-muted sm:block">Drag to explore</p></div>
          <DragScroll className="px-4 lg:px-10">{newIn.map((p) => <div key={p._id} className="w-[68vw] shrink-0 snap-start sm:w-[38vw] lg:w-[22vw] xl:w-[19vw]"><ProductCard product={p} /></div>)}</DragScroll>
        </section>
      )}

      {/* LOOKBOOK (dark) */}
      <section className="mt-28 bg-ink py-24 text-bone lg:mt-40 lg:py-36" aria-labelledby="lookbook">
        <div className="mx-auto max-w-[1500px] px-4 lg:px-10">
          <div className="mb-14 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end"><div><p className="label-caps text-stone">Lookbook</p><h2 id="lookbook" className="display-lg mt-3 max-w-2xl">Worn in the <em className="text-brass">open air.</em></h2></div><p className="max-w-xs text-bone/70">No studio tricks. Real light, real fields, real people. Tap a look to shop it.</p></div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6">
            {[0, 1, 2].map((col) => (
              <div key={col} className={`grid content-start gap-3 lg:gap-6 ${col === 1 ? 'lg:mt-24' : col === 2 ? 'lg:mt-10' : ''} ${col === 2 ? 'hidden lg:grid' : ''}`}>
                {lookbook.filter((_, i) => i % 3 === col).map(({ p, v, img }, k) => (
                  <Reveal key={`${p._id}-${v._id}-${img.order}`}><Link to={`/product/${p.slug}`} className="group relative block overflow-hidden rounded-xs" data-cursor="Shop" onPointerEnter={preloadProduct}>
                    <Pic image={img} ratio={(k + col) % 2 ? '4/5' : '3/4'} sizes="(min-width:1024px) 30vw, 50vw" className="transition-transform duration-700 group-hover:scale-[1.03]" />
                    <span className="label-caps absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-ink/85 to-transparent p-3 text-[0.6875rem] opacity-100 lg:translate-y-2 lg:opacity-0 lg:transition-all lg:group-hover:translate-y-0 lg:group-hover:opacity-100">Shop this look <ArrowUpRight size={14} /></span>
                  </Link></Reveal>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BRAND STORY */}
      <section className="grain mx-auto max-w-[1500px] px-4 py-28 lg:px-10 lg:py-44" aria-label="Brand story">
        <p className="display-lg max-w-5xl lg:text-[clamp(2.5rem,5.2vw,5.5rem)]">We make fewer things, <em className="text-accent">better.</em> Heavy fabric, honest cuts, a fit that looks like you meant it. <span className="text-muted">Nothing loud. Nothing borrowed.</span></p>
      </section>

      {/* TRUST */}
      <section className="hairline-t hairline-b mx-auto grid max-w-[1500px] grid-cols-2 lg:grid-cols-4" aria-label="Our promises">
        {trust.map(({ i: I, t, d }, k) => (
          <div key={t} className={`flex flex-col gap-3 px-4 py-8 lg:px-10 lg:py-12 ${k % 2 === 1 ? 'border-l border-line' : ''} ${k > 0 ? 'lg:border-l lg:border-line' : ''} ${k > 1 ? 'border-t border-line lg:border-t-0' : ''}`}>
            <I size={22} strokeWidth={1.5} className="text-accent" /><h3 className="font-sans text-sm font-semibold uppercase tracking-[0.14em]">{t}</h3><p className="text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>

      {/* RECENTLY VIEWED */}
      {recentProducts.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1500px] px-4 lg:px-10" aria-labelledby="recent">
          <div className="hairline-b mb-8 pb-4"><h2 id="recent" className="label-caps">Recently viewed</h2></div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{recentProducts.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
      {isLoading && <div className="mx-auto mt-10 max-w-[1500px] px-4"><Skeleton className="h-40 w-full" /></div>}
    </>
  );
}

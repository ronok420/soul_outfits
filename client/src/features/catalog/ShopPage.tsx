import { useEffect, useMemo, useState } from 'react';
import { preloadProduct } from '@/features/product/preload';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { Button, ErrorState, Sheet, Swatch } from '@/shared/ui';
import { useSeo } from '@/shared/hooks/useSeo';
import { useSettings } from '@/shared/hooks/useSettings';
import { cn } from '@/shared/lib/cn';
import { useAllProducts, useCategories, useProductList } from './api';
import { ProductCard, ProductCardSkeleton } from './components/ProductCard';

const SORTS = [['featured', 'Featured'], ['newest', 'Newest'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low']] as const;
const PRICES = [['', 'Any price'], ['0-700', 'Under ৳700'], ['700-900', '৳700 – ৳900'], ['900-', 'Over ৳900']] as const;

function Filters({ sp, set }: { sp: URLSearchParams; set: (k: string, v: string) => void }) {
  const { data: all } = useAllProducts();
  const { data: settings } = useSettings();
  const colors = useMemo(() => {
    const m = new Map<string, string>();
    all?.forEach((p) => p.variants.forEach((v) => m.set(v.colorName, v.colorHex)));
    return [...m];
  }, [all]);
  const sizes = settings?.sizes ?? ['M', 'L', 'XL'];
  const price = `${sp.get('minPrice') ?? ''}-${sp.get('maxPrice') ?? ''}`;
  const Group = ({ t, children }: { t: string; children: React.ReactNode }) => <fieldset className="hairline-b py-5"><legend className="label-caps mb-3 text-muted">{t}</legend>{children}</fieldset>;
  const chip = (on: boolean) => cn('tap rounded-xs border px-3.5 text-[0.8125rem] font-semibold transition-colors', on ? 'border-fg bg-fg text-bg' : 'border-fg/25 hover:border-fg');
  return (
    <div>
      <Group t="Colour">
        <div className="-ml-1 flex flex-wrap">{colors.map(([n, h]) => <Swatch key={n} name={n} hex={h} selected={sp.get('color') === n} onClick={() => set('color', sp.get('color') === n ? '' : n)} />)}</div>
        {sp.get('color') && <p className="mt-1 text-sm text-muted">{sp.get('color')}</p>}
      </Group>
      <Group t="Size"><div className="flex flex-wrap gap-2">{sizes.map((s) => <button key={s} className={chip(sp.get('size') === s)} aria-pressed={sp.get('size') === s} onClick={() => set('size', sp.get('size') === s ? '' : s)}>{s}</button>)}</div></Group>
      <Group t="Price"><div className="flex flex-wrap gap-2">{PRICES.map(([v, l]) => <button key={l} className={chip(price === (v || '-'))} onClick={() => { const [a, b] = v.split('-'); set('minPrice', a ?? ''); set('maxPrice', b ?? ''); }}>{l}</button>)}</div></Group>
    </div>
  );
}

export default function ShopPage() {
  const [sp, setSp] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  useEffect(() => { const t = setTimeout(preloadProduct, 800); return () => clearTimeout(t); }, []);
  const { data: cats } = useCategories();
  const filters = { category: sp.get('category') ?? undefined, color: sp.get('color') ?? undefined, size: sp.get('size') ?? undefined, sort: sp.get('sort') ?? 'featured', minPrice: sp.get('minPrice') ?? undefined, maxPrice: sp.get('maxPrice') ?? undefined, q: sp.get('q') ?? undefined };
  const q = useProductList(filters, 12);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.total ?? 0;
  const cat = cats?.find((c) => c.slug === filters.category);
  useSeo({ title: cat ? cat.name : 'Shop', description: cat?.description || 'Heavyweight sweatshirts and brushed checks. Cash on delivery across Bangladesh.' });

  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const active = ['color', 'size', 'minPrice', 'maxPrice'].filter((k) => sp.get(k)).length;
  const clear = () => setSp((p) => { const n = new URLSearchParams(); const c = p.get('category'); if (c) n.set('category', c); return n; });

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-10 pt-10 lg:px-10 lg:pt-16">
      <header className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="label-caps text-muted">{cat ? 'Collection' : 'The collection'}</p>
          <h1 className="display-lg mt-3">{cat?.name ?? 'Everything we make'}</h1>
          {cat?.description && <p className="mt-4 max-w-md text-muted">{cat.description}</p>}
        </div>
        <nav aria-label="Categories" className="flex flex-wrap gap-x-6 gap-y-2">
          <button onClick={() => set('category', '')} className={cn('label-caps tap py-2', !filters.category ? 'text-fg underline decoration-brass decoration-2 underline-offset-8' : 'text-muted hover:text-fg')}>All</button>
          {cats?.map((c) => <button key={c._id} onClick={() => set('category', c.slug)} className={cn('label-caps tap py-2', filters.category === c.slug ? 'text-fg underline decoration-brass decoration-2 underline-offset-8' : 'text-muted hover:text-fg')}>{c.name}</button>)}
        </nav>
      </header>

      <div className="hairline-t mt-8 flex items-center justify-between gap-4 py-4">
        <p className="text-sm text-muted" aria-live="polite">{q.isLoading ? 'Loading…' : `${total} ${total === 1 ? 'piece' : 'pieces'}`}</p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><span className="label-caps hidden text-muted sm:inline">Sort</span>
            <select value={filters.sort} onChange={(e) => set('sort', e.target.value)} className="tap rounded-xs border border-fg/25 bg-surface px-3 text-sm">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setSheet(true)}><SlidersHorizontal size={14} />Filter{active ? ` (${active})` : ''}</Button>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[230px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <Filters sp={sp} set={set} />
          {active > 0 && <button onClick={clear} className="label-caps mt-4 text-accent underline underline-offset-4">Clear filters</button>}
        </aside>
        <section aria-busy={q.isFetching}>
          {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
                {q.isLoading ? Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />) : items.map((p, i) => <ProductCard key={p._id} product={p} priority={i < 3} level={2} />)}
              </div>
              {!q.isLoading && items.length === 0 && (
                <div className="py-24 text-center"><h2 className="display-md">Nothing matches.</h2><p className="mt-3 text-muted">Loosen a filter and try again.</p><Button className="mt-6" variant="outline" onClick={clear}>Clear filters</Button></div>
              )}
              {q.hasNextPage && <div className="mt-14 text-center"><Button variant="outline" size="lg" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>Load more</Button></div>}
            </>
          )}
        </section>
      </div>

      <Sheet open={sheet} side="bottom" onClose={() => setSheet(false)} title="Filters" footer={<div className="flex gap-3"><Button variant="outline" full onClick={clear}>Clear</Button><Button full onClick={() => setSheet(false)}>Show {total}</Button></div>}>
        <Filters sp={sp} set={set} />
      </Sheet>
    </div>
  );
}

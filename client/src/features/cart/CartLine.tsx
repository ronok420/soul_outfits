import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Swatch, toast } from '@/shared/ui';
import { assetUrl } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { cn } from '@/shared/lib/cn';
import { mainImage } from '@/features/catalog/api';
import { MAX_QTY, useCart } from './store';
import type { CartLineData } from './useCartLines';

export function CartLine({ line, onNavigate }: { line: CartLineData; onNavigate?: () => void }) {
  const { item: i, product, unitPrice, stock, unavailable } = line;
  const { setQty, remove, restore, change } = useCart();
  const variant = product?.variants.find((v) => v.colorName === i.color);
  const onRemove = () => {
    const idx = useCart.getState().items.findIndex((x) => x.key === i.key);
    const it = remove(i.key);
    if (it) toast(`${it.name} removed`, { action: { label: 'Undo', onClick: () => restore(it, idx) } });
  };
  const swapColor = (name: string) => {
    const v = product?.variants.find((x) => x.colorName === name); if (!v) return;
    const sizeOk = v.sizes.find((s) => s.size === i.size && s.stock > 0) ? i.size : v.sizes.find((s) => s.stock > 0)?.size;
    if (!sizeOk) { toast(`${name} is sold out`, { tone: 'error' }); return; }
    const m = mainImage(v);
    change(i.key, { color: name, colorHex: v.colorHex, size: sizeOk, image: m?.files.find((f) => f.width >= 480)?.webp ?? m?.files[0]?.webp });
  };
  return (
    <li className={cn('grid grid-cols-[88px_1fr] gap-4 py-5', unavailable && 'opacity-75')}>
      <Link to={`/product/${i.slug}`} onClick={onNavigate} className="block overflow-hidden rounded-xs bg-surface">
        {i.image ? <img src={assetUrl(i.image)} alt={i.name} width={88} height={110} className="aspect-[4/5] size-full object-cover" loading="lazy" /> : <div className="skeleton aspect-[4/5]" />}
      </Link>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><Link to={`/product/${i.slug}`} onClick={onNavigate} className="font-semibold leading-tight hover:underline">{i.name}</Link>
            <p className="mt-0.5 text-sm text-muted">{i.color} · {formatPrice(unitPrice)}</p></div>
          <button onClick={onRemove} aria-label={`Remove ${i.name}`} className="tap -mr-2 -mt-2 grid place-items-center rounded-full text-muted hover:text-fg"><Trash2 size={17} /></button>
        </div>
        {unavailable && <p role="alert" className="mt-1 text-sm font-semibold text-danger">No longer available in this size. Change it or remove it.</p>}
        {variant && product && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="-ml-2 flex">{product.variants.map((v) => <Swatch key={v._id} size="sm" hex={v.colorHex} name={v.colorName} selected={v.colorName === i.color} onClick={() => swapColor(v.colorName)} />)}</div>
            <label className="flex items-center gap-2 text-sm"><span className="sr-only">Size</span>
              <select value={i.size} onChange={(e) => change(i.key, { size: e.target.value })} className="h-9 rounded-xs border border-fg/25 bg-surface px-2 text-sm">
                {variant.sizes.map((s) => <option key={s.size} value={s.size} disabled={s.stock === 0}>{s.size}{s.stock === 0 ? ' (sold out)' : ''}</option>)}
              </select></label>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="inline-flex items-center rounded-xs border border-fg/25" role="group" aria-label={`Quantity for ${i.name}`}>
            <button aria-label="Decrease quantity" onClick={() => setQty(i.key, i.quantity - 1)} className="tap grid place-items-center"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums">{i.quantity}</span>
            <button aria-label="Increase quantity" disabled={i.quantity >= Math.min(MAX_QTY, stock)} onClick={() => setQty(i.key, i.quantity + 1)} className="tap grid place-items-center disabled:opacity-35"><Plus size={14} /></button>
          </div>
          <p className="font-semibold tabular-nums">{formatPrice(unitPrice * i.quantity)}</p>
        </div>
      </div>
    </li>
  );
}

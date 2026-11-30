import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Star, Trash2 } from 'lucide-react';
import { api, assetUrl } from '@/shared/lib/apiClient';
import { shrinkImage } from '@/shared/lib/shrinkImage';
import { cn } from '@/shared/lib/cn';
import { Button, Input, toast } from '@/shared/ui';
import type { Product, Variant } from '@/features/catalog/types';
import { notifyError } from '../api';

interface Props { product: Product; variant: Variant; sizes: string[] }

export function VariantEditor({ product, variant, sizes }: Props) {
  const qc = useQueryClient();
  const base = `/admin/products/${product._id}/variants/${variant._id}`;
  const [name, setName] = useState(variant.colorName);
  const [hex, setHex] = useState(variant.colorHex);
  const [stock, setStock] = useState<Record<string, string>>(() => Object.fromEntries(sizes.map((s) => [s, String(variant.sizes.find((x) => x.size === s)?.stock ?? 0)])));
  const [kind, setKind] = useState<'main' | 'live'>('live');
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const sync = (p: { data: Product }) => { qc.setQueryData(['admin', 'product', product._id], p.data); qc.invalidateQueries({ queryKey: ['admin', 'products'] }); };

  const save = useMutation({
    mutationFn: () => api.patch<Product>(base, { colorName: name.trim(), colorHex: hex, sizes: sizes.map((s) => ({ size: s, stock: Math.max(0, Math.floor(Number(stock[s]) || 0)) })) }),
    onSuccess: (r) => { sync(r); toast(`${name} saved`); }, onError: notifyError,
  });
  const remove = useMutation({ mutationFn: () => api.del<Product>(base), onSuccess: (r) => { sync(r); toast('Colour removed'); }, onError: notifyError });
  const upload = useMutation({
    mutationFn: async (files: File[]) => { const fd = new FormData(); fd.append('type', kind); (await Promise.all(files.map((f) => shrinkImage(f)))).forEach((f) => fd.append('images', f)); return api.post<Product>(`${base}/images`, fd); },
    onSuccess: (r) => { sync(r); toast('Photos uploaded'); }, onError: notifyError,
  });
  const reorder = useMutation({ mutationFn: (order: number[]) => api.put<Product>(`${base}/images/order`, { order }), onSuccess: sync, onError: notifyError });
  const meta = useMutation({ mutationFn: ({ i, type }: { i: number; type: 'main' | 'live' }) => api.patch<Product>(`${base}/images/${i}`, { type }), onSuccess: sync, onError: notifyError });
  const delImg = useMutation({ mutationFn: (i: number) => api.del<Product>(`${base}/images/${i}`), onSuccess: sync, onError: notifyError });

  const pick = (list: FileList | null) => { const f = [...(list ?? [])].filter((x) => /^image\/(jpeg|png|webp)$/.test(x.type)); if (!f.length) return toast('Choose JPG, PNG or WebP photos', { tone: 'error' }); upload.mutate(f); };
  const drop = (to: number) => {
    if (drag === null || drag === to) return;
    const order = variant.images.map((_, i) => i); const [m] = order.splice(drag, 1); order.splice(to, 0, m!);
    reorder.mutate(order); setDrag(null);
  };
  const dirty = name !== variant.colorName || hex !== variant.colorHex || sizes.some((s) => String(variant.sizes.find((x) => x.size === s)?.stock ?? 0) !== stock[s]);

  return (
    <section className="rounded-sm border border-line bg-surface" aria-label={`${variant.colorName} colour`}>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="size-5 rounded-full border border-ink/25" style={{ background: hex }} aria-hidden />
        <h3 className="font-sans text-base font-semibold">{variant.colorName}</h3>
        <button onClick={() => confirm(`Remove ${variant.colorName} and its photos?`) && remove.mutate()} className="label-caps ml-auto inline-flex items-center gap-1.5 text-oxblood hover:underline"><Trash2 size={14} />Remove colour</button>
      </header>
      <div className="grid gap-6 p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Input label="Colour name" value={name} onChange={(e) => setName(e.target.value)} />
          <label className="grid gap-1.5"><span className="label-caps text-muted">Swatch</span><input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="tap h-12 w-24 cursor-pointer rounded-xs border border-line bg-surface p-1" aria-label="Pick swatch colour" /></label>
        </div>
        <div>
          <p className="label-caps mb-2 text-muted">Stock by size</p>
          <div className="flex flex-wrap gap-3">{sizes.map((s) => (
            <label key={s} className="grid gap-1 text-center"><span className="label-caps">{s}</span><input type="number" min={0} value={stock[s] ?? '0'} onChange={(e) => setStock({ ...stock, [s]: e.target.value })} className="tap w-20 rounded-xs border border-line bg-surface px-2 text-center" /></label>))}</div>
          <p className="mt-2 text-xs text-muted">Sizes come from Settings. A size with 0 shows as sold out.</p>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="label-caps text-muted">Photos ({variant.images.length})</p>
            <div className="inline-flex rounded-xs border border-line p-0.5" role="group" aria-label="Upload as">{(['main', 'live'] as const).map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={cn('label-caps tap rounded-[2px] px-3', kind === k ? 'bg-ink text-bone' : 'text-muted')}>{k === 'main' ? 'Studio (main)' : 'On body'}</button>)}</div></div>
          <div role="button" tabIndex={0} onClick={() => file.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && file.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (drag === null) pick(e.dataTransfer.files); }}
            className={cn('grid cursor-pointer place-items-center gap-1 rounded-sm border-2 border-dashed px-4 py-8 text-center text-sm transition-colors', over ? 'border-ink bg-ink/5' : 'border-line hover:border-ink/40')}>
            <ImagePlus size={22} aria-hidden /><p><b>Drop photos here</b> or click to choose</p><p className="text-xs text-muted">{upload.isPending ? 'Optimising and uploading… this can take a minute' : `They will be added as ${kind === 'main' ? 'the studio photo' : 'on-body photos'}. JPG, PNG, WebP, up to 15 MB.`}</p>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
          </div>
          {variant.images.length > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {variant.images.map((im, i) => (
                <li key={i} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.stopPropagation(); drop(i); }}
                  className={cn('group relative cursor-grab overflow-hidden rounded-xs border bg-ink/5', im.type === 'main' ? 'border-brass' : 'border-line', drag === i && 'opacity-40')}>
                  <img src={assetUrl(im.files[0]?.webp)} alt={im.alt ?? ''} className="aspect-[4/5] w-full object-cover" draggable={false} />
                  <span className={cn('absolute left-1 top-1 rounded-xs px-1.5 py-0.5 text-[0.625rem] font-bold uppercase', im.type === 'main' ? 'bg-brass text-ink' : 'bg-ink text-bone')}>{im.type === 'main' ? 'Main' : `Live ${im.order}`}</span>
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/75 p-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <button aria-label={im.type === 'main' ? 'Make on-body photo' : 'Make main photo'} title={im.type === 'main' ? 'Make on-body' : 'Make main'} onClick={() => meta.mutate({ i, type: im.type === 'main' ? 'live' : 'main' })} className="tap-sm grid size-8 place-items-center text-bone"><Star size={15} className={im.type === 'main' ? 'fill-brass text-brass' : ''} /></button>
                    <button aria-label="Delete photo" onClick={() => confirm('Delete this photo?') && delImg.mutate(i)} className="grid size-8 place-items-center text-bone"><Trash2 size={15} /></button></div>
                </li>))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted">Drag photos to reorder. The star marks the main studio photo. Live photos follow in order.</p>
        </div>
        <div><Button onClick={() => save.mutate()} loading={save.isPending} disabled={!dirty} variant="primary">Save colour & stock</Button></div>
      </div>
    </section>
  );
}

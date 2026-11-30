import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { api } from '@/shared/lib/apiClient';
import { Button, ErrorState, Input, Select, Skeleton, Textarea, toast } from '@/shared/ui';
import type { Category, Product } from '@/features/catalog/types';
import { notifyError, useAdminSettings } from '../api';
import { Card, PageHeader, Toggle } from '../ui';
import { VariantEditor } from './VariantEditor';

type Form = { name: string; category: string; description: string; fabric: string; fit: string; careInstructions: string; basePrice: string; compareAtPrice: string; tags: string; isFeatured: boolean; isNewArrival: boolean; isActive: boolean };
const empty: Form = { name: '', category: '', description: '', fabric: '', fit: 'Regular', careInstructions: 'Machine wash cold. Do not bleach. Dry in shade.', basePrice: '', compareAtPrice: '', tags: '', isFeatured: false, isNewArrival: true, isActive: true };

export default function ProductEditPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: p, isLoading, isError, refetch } = useQuery({ queryKey: ['admin', 'product', id], enabled: !isNew, queryFn: async () => (await api.get<Product & { isActive: boolean }>(`/admin/products/${id}`)).data });
  const { data: cats } = useQuery({ queryKey: ['admin', 'categories'], queryFn: async () => (await api.get<Category[]>('/admin/categories')).data });
  const { data: settings } = useAdminSettings();
  const [f, setF] = useState<Form>(empty);
  const [nc, setNc] = useState({ name: '', hex: '#111111' });
  useEffect(() => {
    if (p) setF({ name: p.name, category: typeof p.category === 'string' ? p.category : p.category._id, description: p.description ?? '', fabric: p.fabric ?? '', fit: p.fit ?? '', careInstructions: p.careInstructions ?? '', basePrice: String(p.basePrice), compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '', tags: (p.tags ?? []).join(', '), isFeatured: p.isFeatured, isNewArrival: p.isNewArrival, isActive: p.isActive });
  }, [p]);
  useEffect(() => { if (isNew && cats?.length && !f.category) setF((x) => ({ ...x, category: cats[0]!._id })); }, [cats, isNew]); // eslint-disable-line

  const body = () => ({ name: f.name.trim(), category: f.category, description: f.description, fabric: f.fabric, fit: f.fit, careInstructions: f.careInstructions, basePrice: Number(f.basePrice), compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : null, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean), isFeatured: f.isFeatured, isNewArrival: f.isNewArrival, isActive: f.isActive });
  const save = useMutation({
    mutationFn: () => (isNew ? api.post<Product>('/admin/products', body()) : api.patch<Product>(`/admin/products/${id}`, body())),
    onSuccess: ({ data }) => { qc.invalidateQueries({ queryKey: ['admin', 'products'] }); qc.setQueryData(['admin', 'product', data._id], data); qc.invalidateQueries({ queryKey: ['products'] }); qc.invalidateQueries({ queryKey: ['products-all'] }); toast(isNew ? 'Product created. Now add a colour and photos.' : 'Saved'); if (isNew) nav(`/admin/products/${data._id}`, { replace: true }); },
    onError: notifyError,
  });
  const addVariant = useMutation({
    mutationFn: () => api.post<Product>(`/admin/products/${id}/variants`, { colorName: nc.name.trim(), colorHex: nc.hex, sizes: (settings?.sizes ?? []).map((s) => ({ size: s, stock: 0 })) }),
    onSuccess: ({ data }) => { qc.setQueryData(['admin', 'product', id], data); setNc({ name: '', hex: '#111111' }); toast('Colour added. Upload photos and set stock.'); }, onError: notifyError,
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const valid = f.name.trim().length >= 2 && f.category && Number(f.basePrice) > 0;

  if (!isNew && isError) return <ErrorState title="Product not found." onRetry={() => refetch()} />;
  if (!isNew && (isLoading || !p)) return <Skeleton className="h-96 w-full" />;
  return (
    <>
      <Link to="/admin/products" className="label-caps mb-4 inline-flex items-center gap-1.5 text-muted hover:text-ink"><ArrowLeft size={14} />Products</Link>
      <PageHeader title={isNew ? 'New product' : f.name || 'Product'}>
        {!isNew && p && <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer"><Button size="sm" variant="outline"><ExternalLink size={14} />View in store</Button></a>}
        <Button size="sm" variant="brass" loading={save.isPending} disabled={!valid} onClick={() => save.mutate()}>{isNew ? 'Create product' : 'Save changes'}</Button>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input className="sm:col-span-2" label="Name" value={f.name} onChange={(e) => set('name', e.target.value)} />
            <Select label="Category" value={f.category} onChange={(e) => set('category', e.target.value)}>{cats?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select>
            <Input label="Tags (comma separated)" value={f.tags} onChange={(e) => set('tags', e.target.value)} />
            <Input label="Price (৳)" type="number" min={0} inputMode="numeric" value={f.basePrice} onChange={(e) => set('basePrice', e.target.value)} />
            <Input label="Compare-at price (৳, optional)" type="number" min={0} inputMode="numeric" hint="Shows a struck-through old price and a Sale badge" value={f.compareAtPrice} onChange={(e) => set('compareAtPrice', e.target.value)} />
            <Textarea className="sm:col-span-2" label="Description" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} />
            <Textarea label="Fabric / material" rows={2} value={f.fabric} onChange={(e) => set('fabric', e.target.value)} />
            <Input label="Fit" value={f.fit} onChange={(e) => set('fit', e.target.value)} />
            <Textarea className="sm:col-span-2" label="Care instructions" rows={2} value={f.careInstructions} onChange={(e) => set('careInstructions', e.target.value)} />
          </div>
        </Card>
        <Card title="Visibility">
          <div className="grid gap-4">
            <Toggle label="Visible in store" checked={f.isActive} onChange={(v) => set('isActive', v)} />
            <Toggle label="Featured (shown first)" checked={f.isFeatured} onChange={(v) => set('isFeatured', v)} />
            <Toggle label="New arrival (New badge, New in row)" checked={f.isNewArrival} onChange={(v) => set('isNewArrival', v)} />
          </div>
        </Card>
      </div>

      {!isNew && p && (
        <div className="mt-8">
          <h2 className="font-display mb-4 text-2xl">Colours, photos & stock</h2>
          <div className="grid gap-6">
            {p.variants.map((v) => <VariantEditor key={v._id} product={p} variant={v} sizes={settings?.sizes ?? []} />)}
            <Card title="Add a colour">
              <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
                <Input label="Colour name" placeholder="e.g. Navy" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
                <label className="grid gap-1.5"><span className="label-caps text-muted">Swatch</span><input type="color" value={nc.hex} onChange={(e) => setNc({ ...nc, hex: e.target.value })} className="tap h-12 w-24 cursor-pointer rounded-xs border border-line bg-surface p-1" aria-label="Pick swatch colour" /></label>
                <Button onClick={() => addVariant.mutate()} loading={addVariant.isPending} disabled={!nc.name.trim()}><Plus size={14} />Add colour</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

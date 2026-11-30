import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { api, assetUrl } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { Button, Skeleton, toast } from '@/shared/ui';
import { mainImage } from '@/features/catalog/api';
import type { Product } from '@/features/catalog/types';
import { notifyError } from '../api';
import { Empty, PageHeader, Pagination, Td, Th, Toggle } from '../ui';

export default function ProductsPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'products', page, q], placeholderData: (p) => p, queryFn: () => api.get<Product[]>(`/admin/products?includeInactive=true&page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ''}`) });
  const items = data?.data ?? [];
  const inv = () => qc.invalidateQueries({ queryKey: ['admin', 'products'] });
  const toggle = useMutation({ mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => api.patch(`/admin/products/${id}`, { isActive }), onSuccess: inv, onError: notifyError });
  const dup = useMutation({ mutationFn: (id: string) => api.post<Product>(`/admin/products/${id}/duplicate`), onSuccess: ({ data }) => { toast('Duplicated as a hidden draft'); nav(`/admin/products/${data._id}`); }, onError: notifyError });
  const del = useMutation({ mutationFn: (id: string) => api.del(`/admin/products/${id}`), onSuccess: () => { toast('Product deleted'); inv(); }, onError: notifyError });
  const stock = (p: Product) => p.variants.reduce((n, v) => n + v.sizes.reduce((m, s) => m + s.stock, 0), 0);

  return (
    <>
      <PageHeader title="Products" sub="Prices, photos, colours and stock">
        <Link to="/admin/products/new"><Button size="sm" variant="brass"><Plus size={14} />New product</Button></Link>
      </PageHeader>
      <label className="mb-4 block"><span className="sr-only">Search products</span><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search products" className="tap w-full max-w-sm rounded-xs border border-line bg-surface px-3 text-sm" /></label>
      <div className="overflow-x-auto rounded-sm border border-line bg-surface">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line"><tr><Th>Product</Th><Th>Category</Th><Th className="text-right">Price</Th><Th className="text-right">Stock</Th><Th>Visible</Th><Th className="text-right">Actions</Th></tr></thead>
          <tbody>
            {isLoading && Array.from({ length: 4 }, (_, i) => <tr key={i}><td colSpan={6} className="p-3"><Skeleton className="h-12 w-full" /></td></tr>)}
            {items.map((p) => {
              const im = mainImage(p.variants[0]);
              return (
                <tr key={p._id} className="border-t border-line hover:bg-ink/[.03]">
                  <Td><Link to={`/admin/products/${p._id}`} className="flex items-center gap-3">
                    {im ? <img src={assetUrl(im.files[0]?.webp)} alt="" width={44} height={55} className="aspect-[4/5] w-11 rounded-xs object-cover" /> : <span className="grid aspect-[4/5] w-11 place-items-center rounded-xs bg-ink/10 text-[0.625rem]">No photo</span>}
                    <span><b className="font-semibold underline-offset-4 hover:underline">{p.name}</b><br /><span className="text-muted">{p.variants.map((v) => v.colorName).join(', ') || 'No colours yet'}</span></span></Link></Td>
                  <Td>{typeof p.category === 'string' ? '' : p.category.name}</Td>
                  <Td className="text-right tabular-nums">{formatPrice(p.basePrice)}</Td>
                  <Td className="text-right tabular-nums">{stock(p) <= 5 ? <span className="font-semibold text-oxblood">{stock(p)}</span> : stock(p)}</Td>
                  <Td><Toggle label={`${p.name} visible`} checked={(p as any).isActive} onChange={(v) => toggle.mutate({ id: p._id, isActive: v })} /></Td>
                  <Td className="text-right"><div className="flex justify-end gap-1">
                    <button aria-label={`Duplicate ${p.name}`} onClick={() => dup.mutate(p._id)} className="tap grid place-items-center rounded-full hover:bg-ink/8"><Copy size={16} /></button>
                    <button aria-label={`Delete ${p.name}`} onClick={() => confirm(`Delete "${p.name}"? It disappears from the store (orders keep their copy).`) && del.mutate(p._id)} className="tap grid place-items-center rounded-full text-oxblood hover:bg-ink/8"><Trash2 size={16} /></button></div></Td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!isLoading && !items.length && <Empty>No products found.</Empty>}
      </div>
      <Pagination page={page} pages={data?.meta?.pages ?? 1} onPage={setPage} />
    </>
  );
}

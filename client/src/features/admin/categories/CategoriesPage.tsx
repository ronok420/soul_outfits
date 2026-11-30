import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { api, assetUrl } from '@/shared/lib/apiClient';
import { shrinkImage } from '@/shared/lib/shrinkImage';
import { Button, Input, Skeleton, Textarea, toast } from '@/shared/ui';
import type { Category } from '@/features/catalog/types';
import { notifyError } from '../api';
import { Card, PageHeader, Toggle } from '../ui';

type Cat = Category & { isActive: boolean };

function Row({ c, i, last, onMove }: { c: Cat; i: number; last: boolean; onMove: (i: number, d: -1 | 1) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(c.name); const [desc, setDesc] = useState(c.description ?? '');
  const inv = () => { qc.invalidateQueries({ queryKey: ['admin', 'categories'] }); qc.invalidateQueries({ queryKey: ['categories'] }); };
  const patch = useMutation({ mutationFn: (b: object) => api.patch(`/admin/categories/${c._id}`, b), onSuccess: () => { toast('Saved'); inv(); }, onError: notifyError });
  const del = useMutation({ mutationFn: () => api.del(`/admin/categories/${c._id}`), onSuccess: () => { toast('Category deleted'); inv(); }, onError: notifyError });
  const up = useMutation({
    mutationFn: async (f: File) => { const fd = new FormData(); fd.append('image', await shrinkImage(f)); return (await api.post<{ url: string }>('/admin/uploads', fd)).data.url; },
    onSuccess: (url) => patch.mutate({ coverImage: url }), onError: notifyError,
  });
  const dirty = name !== c.name || desc !== (c.description ?? '');
  return (
    <li className="grid gap-4 border-t border-line p-5 first:border-0 sm:grid-cols-[110px_1fr_auto]">
      <label className="group relative block cursor-pointer overflow-hidden rounded-xs bg-ink/5" aria-label={`Change cover for ${c.name}`}>
        {c.coverImage ? <img src={assetUrl(c.coverImage)} alt="" className="aspect-[4/5] w-full object-cover" /> : <span className="grid aspect-[4/5] place-items-center text-xs text-muted">No cover</span>}
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-ink/75 py-1 text-[0.625rem] font-semibold uppercase tracking-wider text-bone">{up.isPending ? 'Uploading…' : <><ImagePlus size={12} />Cover</>}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) up.mutate(f); e.target.value = ''; }} />
      </label>
      <div className="grid content-start gap-3">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Textarea label="Description" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
        <div className="flex flex-wrap items-center gap-4"><Button size="sm" disabled={!dirty} loading={patch.isPending} onClick={() => patch.mutate({ name: name.trim(), description: desc })}>Save</Button>
          <Toggle label="Visible" checked={c.isActive} onChange={(v) => patch.mutate({ isActive: v })} /></div>
      </div>
      <div className="flex gap-1 sm:flex-col">
        <button aria-label="Move up" disabled={i === 0} onClick={() => onMove(i, -1)} className="tap grid place-items-center rounded-xs border border-line disabled:opacity-35"><ArrowUp size={16} /></button>
        <button aria-label="Move down" disabled={last} onClick={() => onMove(i, 1)} className="tap grid place-items-center rounded-xs border border-line disabled:opacity-35"><ArrowDown size={16} /></button>
        <button aria-label={`Delete ${c.name}`} onClick={() => confirm(`Delete "${c.name}"?`) && del.mutate()} className="tap grid place-items-center rounded-xs border border-line text-oxblood"><Trash2 size={16} /></button>
      </div>
    </li>
  );
}

export default function CategoriesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'categories'], queryFn: async () => (await api.get<Cat[]>('/admin/categories')).data });
  const [name, setName] = useState('');
  const inv = () => { qc.invalidateQueries({ queryKey: ['admin', 'categories'] }); qc.invalidateQueries({ queryKey: ['categories'] }); };
  const create = useMutation({ mutationFn: () => api.post('/admin/categories', { name: name.trim() }), onSuccess: () => { setName(''); toast('Category created'); inv(); }, onError: notifyError });
  const reorder = useMutation({ mutationFn: (ids: string[]) => api.put('/admin/categories/reorder', { ids }), onSuccess: inv, onError: notifyError });
  const move = (i: number, d: -1 | 1) => { const ids = data!.map((c) => c._id); [ids[i], ids[i + d]] = [ids[i + d]!, ids[i]!]; reorder.mutate(ids); };
  return (
    <>
      <PageHeader title="Categories" sub="Shown in the shop menu and on the home page, in this order" />
      <Card className="mb-6" title="New category"><form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2) create.mutate(); }}><Input className="min-w-60 flex-1" label="Name" value={name} onChange={(e) => setName(e.target.value)} /><Button type="submit" loading={create.isPending} disabled={name.trim().length < 2}>Create</Button></form></Card>
      <div className="rounded-sm border border-line bg-surface">
        {isLoading ? <div className="p-5"><Skeleton className="h-40 w-full" /></div> : <ul>{data?.map((c, i) => <Row key={c._id} c={c} i={i} last={i === data.length - 1} onMove={move} />)}</ul>}
      </div>
    </>
  );
}

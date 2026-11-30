import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { api, assetUrl } from '@/shared/lib/apiClient';
import { shrinkImage } from '@/shared/lib/shrinkImage';
import { Button, Input, Skeleton, toast } from '@/shared/ui';
import { notifyError, useAdminSettings, useMe, type AdminSettings } from '../api';
import { Card, PageHeader } from '../ui';

const num = (v: string) => (v === '' ? null : Math.max(0, Number(v) || 0));

export default function SettingsPage() {
  const { data, isLoading } = useAdminSettings();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [s, setS] = useState<AdminSettings | null>(null);
  const [newSize, setNewSize] = useState('');
  const [upIdx, setUpIdx] = useState<number | null>(null);
  useEffect(() => { if (data) setS(structuredClone(data)); }, [data]);
  const save = useMutation({
    mutationFn: () => { const { sizeChart, fitFinderRules, heroSlides, ...rest } = s!; return api.put('/admin/settings', { ...rest, heroSlides: heroSlides.filter((h) => h.image && h.headline), sizeChart, fitFinderRules }); },
    onSuccess: () => { toast('Settings saved'); qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: notifyError,
  });
  if (isLoading || !s) return <Skeleton className="h-96 w-full" />;
  const owner = me?.role === 'owner';
  const up = <K extends keyof AdminSettings>(k: K, v: AdminSettings[K]) => setS((x) => ({ ...x!, [k]: v }));
  const upload = async (i: number, f: File) => {
    setUpIdx(i);
    try { const fd = new FormData(); fd.append('image', await shrinkImage(f)); const { data } = await api.post<{ url: string }>('/admin/uploads', fd); const h = [...s.heroSlides]; h[i] = { ...h[i]!, image: data.url }; up('heroSlides', h); }
    catch (e) { notifyError(e); } finally { setUpIdx(null); }
  };
  const addSize = () => { const v = newSize.trim().toUpperCase(); if (v && !s.sizes.includes(v)) { up('sizes', [...s.sizes, v]); } setNewSize(''); };
  const cell = 'tap w-full rounded-xs border border-line bg-surface px-2 text-sm';

  return (
    <>
      <PageHeader title="Settings" sub="Everything the storefront reads from here">
        <Button variant="brass" size="sm" loading={save.isPending} disabled={!owner} onClick={() => save.mutate()}>Save settings</Button>
      </PageHeader>
      {!owner && <p className="mb-4 rounded-sm border border-line bg-surface px-4 py-3 text-sm text-muted">Only the owner can change settings. You can view them here.</p>}
      <fieldset disabled={!owner} className="grid gap-6">
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Delivery charges">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Inside Dhaka (৳)" type="number" min={0} value={s.deliveryCharges.insideDhaka} onChange={(e) => up('deliveryCharges', { ...s.deliveryCharges, insideDhaka: Number(e.target.value) || 0 })} />
              <Input label="Outside Dhaka (৳)" type="number" min={0} value={s.deliveryCharges.outsideDhaka} onChange={(e) => up('deliveryCharges', { ...s.deliveryCharges, outsideDhaka: Number(e.target.value) || 0 })} />
              <Input className="sm:col-span-2" label="Free delivery above (৳, leave empty to turn off)" type="number" min={0} value={s.freeDeliveryThreshold ?? ''} onChange={(e) => up('freeDeliveryThreshold', num(e.target.value))} />
            </div>
          </Card>
          <Card title="Sizes offered">
            <div className="flex flex-wrap gap-2">{s.sizes.map((z) => <span key={z} className="inline-flex items-center gap-1.5 rounded-xs border border-line px-3 py-2 text-sm font-semibold">{z}<button type="button" aria-label={`Remove size ${z}`} onClick={() => s.sizes.length > 1 && up('sizes', s.sizes.filter((x) => x !== z))}><X size={14} /></button></span>)}</div>
            <div className="mt-4 flex gap-2"><input value={newSize} onChange={(e) => setNewSize(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSize())} placeholder="Add size, e.g. XXL" aria-label="New size" className={cell + ' max-w-48'} /><Button type="button" variant="outline" size="sm" onClick={addSize}>Add</Button></div>
            <p className="mt-3 text-xs text-muted">Removing a size hides it from the stock grid. Existing stock is kept in the database. XXL is not offered right now.</p>
          </Card>
        </div>

        <Card title="Announcement & contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input className="sm:col-span-2" label="Announcement bar text" value={s.announcementBar} onChange={(e) => up('announcementBar', e.target.value)} />
            <Input label="Store phone" value={s.storePhone} onChange={(e) => up('storePhone', e.target.value)} />
            <Input label="WhatsApp number" hint="Digits with country code or 01XXXXXXXXX. Shows the chat button and WhatsApp order link." value={s.whatsappNumber} onChange={(e) => up('whatsappNumber', e.target.value)} />
            <Input label="Facebook page link" value={s.facebookUrl} onChange={(e) => up('facebookUrl', e.target.value)} />
            <Input label="Messenger link" value={s.messengerUrl} onChange={(e) => up('messengerUrl', e.target.value)} />
            <Input className="sm:col-span-2" label="Store address" value={s.address} onChange={(e) => up('address', e.target.value)} />
          </div>
        </Card>

        <Card title="Hero photo" action={<Button type="button" size="sm" variant="outline" onClick={() => up('heroSlides', [...s.heroSlides, { image: '', headline: '' }])}><Plus size={14} />Add</Button>}>
          {!s.heroSlides.length && <p className="text-sm text-muted">Using the default: the Zipper Sweatshirt on-body photo. Add one to replace it. The first slide is used.</p>}
          <ul className="grid gap-4">{s.heroSlides.map((h, i) => (
            <li key={i} className="grid gap-4 rounded-sm border border-line p-4 sm:grid-cols-[120px_1fr_auto]">
              <label className="relative block cursor-pointer overflow-hidden rounded-xs bg-ink/5">{h.image ? <img src={assetUrl(h.image)} alt="" className="aspect-[4/5] w-full object-cover" /> : <span className="grid aspect-[4/5] place-items-center text-xs text-muted">No photo</span>}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-ink/75 py-1 text-[0.625rem] font-semibold uppercase text-bone">{upIdx === i ? 'Uploading…' : <><ImagePlus size={12} />Photo</>}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(i, f); e.target.value = ''; }} /></label>
              <div className="grid content-start gap-3"><Input label="Caption" value={h.headline} onChange={(e) => { const a = [...s.heroSlides]; a[i] = { ...h, headline: e.target.value }; up('heroSlides', a); }} />
                <Input label="Link (e.g. /shop?category=checked-shirt)" value={h.link ?? ''} onChange={(e) => { const a = [...s.heroSlides]; a[i] = { ...h, link: e.target.value }; up('heroSlides', a); }} /></div>
              <button type="button" aria-label="Remove hero photo" onClick={() => up('heroSlides', s.heroSlides.filter((_, k) => k !== i))} className="tap grid place-items-center text-oxblood"><Trash2 size={16} /></button>
            </li>))}</ul>
        </Card>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Size chart (inches)" action={<Button type="button" size="sm" variant="outline" onClick={() => up('sizeChart', [...s.sizeChart, { size: '', chest: '', length: '', shoulder: '', sleeve: '' }])}><Plus size={14} />Row</Button>}>
            <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead><tr className="label-caps text-left text-muted">{['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve', ''].map((h) => <th key={h} className="pb-2 pr-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{s.sizeChart.map((r, i) => (<tr key={i}>{(['size', 'chest', 'length', 'shoulder', 'sleeve'] as const).map((k) => <td key={k} className="pb-2 pr-2"><input aria-label={`${k} row ${i + 1}`} value={r[k] ?? ''} onChange={(e) => { const a = [...s.sizeChart]; a[i] = { ...r, [k]: e.target.value }; up('sizeChart', a); }} className={cell} /></td>)}
                <td className="pb-2"><button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => up('sizeChart', s.sizeChart.filter((_, k) => k !== i))} className="tap grid place-items-center text-oxblood"><Trash2 size={15} /></button></td></tr>))}</tbody></table></div>
          </Card>
          <Card title="Fit finder rules" action={<Button type="button" size="sm" variant="outline" onClick={() => up('fitFinderRules', [...s.fitFinderRules, { maxHeightCm: 180, maxWeightKg: 80, size: s.sizes[0] ?? 'M' }])}><Plus size={14} />Rule</Button>}>
            <p className="mb-3 text-xs text-muted">Rules run top to bottom. The customer's height and weight are each matched to the first rule they fit under, and the larger size wins. Keep the last rule high so everyone matches.</p>
            <table className="w-full text-sm"><thead><tr className="label-caps text-left text-muted"><th className="pb-2 pr-2 font-semibold">Height up to (cm)</th><th className="pb-2 pr-2 font-semibold">Weight up to (kg)</th><th className="pb-2 pr-2 font-semibold">Size</th><th /></tr></thead>
              <tbody>{s.fitFinderRules.map((r, i) => (<tr key={i}>
                <td className="pb-2 pr-2"><input type="number" aria-label={`Max height rule ${i + 1}`} value={r.maxHeightCm} onChange={(e) => { const a = [...s.fitFinderRules]; a[i] = { ...r, maxHeightCm: Number(e.target.value) }; up('fitFinderRules', a); }} className={cell} /></td>
                <td className="pb-2 pr-2"><input type="number" aria-label={`Max weight rule ${i + 1}`} value={r.maxWeightKg} onChange={(e) => { const a = [...s.fitFinderRules]; a[i] = { ...r, maxWeightKg: Number(e.target.value) }; up('fitFinderRules', a); }} className={cell} /></td>
                <td className="pb-2 pr-2"><select aria-label={`Size rule ${i + 1}`} value={r.size} onChange={(e) => { const a = [...s.fitFinderRules]; a[i] = { ...r, size: e.target.value }; up('fitFinderRules', a); }} className={cell}>{s.sizes.map((z) => <option key={z}>{z}</option>)}</select></td>
                <td className="pb-2"><button type="button" aria-label={`Remove rule ${i + 1}`} onClick={() => up('fitFinderRules', s.fitFinderRules.filter((_, k) => k !== i))} className="tap grid place-items-center text-oxblood"><Trash2 size={15} /></button></td></tr>))}</tbody></table>
          </Card>
        </div>
      </fieldset>
    </>
  );
}

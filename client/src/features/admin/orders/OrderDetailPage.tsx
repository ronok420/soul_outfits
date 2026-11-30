import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, MessageCircle, Phone, Printer } from 'lucide-react';
import { api, assetUrl } from '@/shared/lib/apiClient';
import { DISTRICTS } from '@/shared/lib/districts';
import { formatPrice } from '@/shared/lib/formatPrice';
import { Button, ErrorState, Input, Select, Skeleton, Textarea, toast } from '@/shared/ui';
import { apiBase, notifyError } from '../api';
import { Card, PageHeader, StatusBadge, fmtDate } from '../ui';

const NEXT: Record<string, string[]> = { pending: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered', 'returned'], delivered: ['returned'] };
const intl = (p: string) => '88' + p.replace(/^0/, '');

export default function OrderDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data: o, isLoading, isError, refetch } = useQuery({ queryKey: ['admin', 'order', id], queryFn: async () => (await api.get<any>(`/admin/orders/${id}`)).data });
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>(null);
  const [adminNotes, setAdminNotes] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });
  const status = useMutation({ mutationFn: (s: string) => api.patch(`/admin/orders/${id}/status`, { status: s, note: note.trim() || undefined }), onSuccess: () => { toast('Status updated'); setNote(''); refresh(); }, onError: notifyError });
  const save = useMutation({ mutationFn: (body: object) => api.patch(`/admin/orders/${id}`, body), onSuccess: () => { toast('Saved'); setEditing(false); refresh(); }, onError: notifyError });

  if (isError) return <ErrorState title="Order not found." onRetry={() => refetch()} />;
  if (isLoading || !o) return <Skeleton className="h-96 w-full" />;
  const editable = ['pending', 'confirmed'].includes(o.status);
  const c = o.customer;
  const setQty = (i: number, q: number) => {
    const items = o.items.map((x: any, k: number) => (k === i ? { ...x, quantity: q } : x)).filter((x: any) => x.quantity > 0).map((x: any) => ({ productId: String(x.productId), color: x.color, size: x.size, quantity: x.quantity }));
    if (!items.length) return toast('An order needs at least one item. Cancel it instead.', { tone: 'error' });
    save.mutate({ items });
  };

  return (
    <>
      <Link to="/admin/orders" className="label-caps mb-4 inline-flex items-center gap-1.5 text-muted hover:text-ink"><ArrowLeft size={14} />Orders</Link>
      <PageHeader title={o.orderNumber} sub={`Placed ${fmtDate(o.createdAt)} · ${o.source}`}>
        <StatusBadge status={o.status} />
        <a href={`${apiBase()}/admin/orders/${o._id}/invoice`} target="_blank" rel="noreferrer"><Button variant="outline" size="sm"><Printer size={14} />Invoice / packing slip</Button></a>
      </PageHeader>

      {o.duplicateWarning && <p role="alert" className="mb-4 flex items-center gap-2 rounded-sm border border-oxblood/40 bg-[#F3E3E3] px-4 py-3 text-sm text-oxblood"><AlertTriangle size={16} />Possible duplicate or fake order: {o.duplicateWarning}.</p>}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-6">
          <Card title="Items">
            <ul className="divide-y divide-line">{o.items.map((i: any, k: number) => (
              <li key={k} className="grid grid-cols-[56px_1fr_auto] items-center gap-4 py-3">
                {i.image ? <img src={assetUrl(i.image)} alt="" width={56} height={70} className="aspect-[4/5] rounded-xs object-cover" /> : <span />}
                <div><p className="font-semibold">{i.name}</p><p className="text-sm text-muted">{i.color} · {i.size} · {formatPrice(i.unitPrice)}</p></div>
                <div className="flex items-center gap-3">
                  {editable ? <label className="text-sm"><span className="sr-only">Quantity</span><input type="number" min={0} max={10} defaultValue={i.quantity} onBlur={(e) => Number(e.target.value) !== i.quantity && setQty(k, Number(e.target.value))} className="tap w-16 rounded-xs border border-line bg-surface px-2 text-center" /></label> : <span>×{i.quantity}</span>}
                  <span className="w-20 text-right font-semibold tabular-nums">{formatPrice(i.lineTotal)}</span></div>
              </li>))}</ul>
            <dl className="mt-3 grid gap-1 border-t border-line pt-3 text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div><div className="flex justify-between"><dt className="text-muted">Delivery ({o.deliveryZone === 'insideDhaka' ? 'inside Dhaka' : 'outside Dhaka'})</dt><dd>{formatPrice(o.deliveryCharge)}</dd></div><div className="flex justify-between text-base font-semibold"><dt>Collect on delivery</dt><dd>{formatPrice(o.total)}</dd></div></dl>
            {editable && <p className="mt-3 text-xs text-muted">Change a quantity and click away to save. Set 0 to remove a line. Stock and totals update automatically.</p>}
          </Card>

          <Card title="Status history">
            <ol className="grid gap-3">{[...o.statusHistory].reverse().map((h: any, k: number) => (
              <li key={k} className="grid grid-cols-[auto_1fr] items-baseline gap-3 text-sm"><StatusBadge status={h.status} /><span><span className="text-muted">{fmtDate(h.at)} · {h.by}</span>{h.note && <><br />{h.note}</>}</span></li>))}</ol>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card title="Update status">
            {NEXT[o.status] ? (
              <div className="grid gap-3">
                <Textarea label="Note (saved to history)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex flex-wrap gap-2">{NEXT[o.status]!.map((s) => <Button key={s} variant={s === 'cancelled' || s === 'returned' ? 'danger' : 'brass'} loading={status.isPending} onClick={() => (s === 'cancelled' || s === 'returned') && !confirm(`Mark this order ${s}? Stock will be restored.`) ? null : status.mutate(s)}>Mark {s}</Button>)}</div>
              </div>
            ) : <p className="text-sm text-muted">This order is {o.status}. No further changes.</p>}
          </Card>

          <Card title="Customer" action={<button onClick={() => { setForm({ ...c }); setEditing((e) => !e); }} className="label-caps text-accent underline underline-offset-4">{editing ? 'Cancel' : 'Edit'}</button>}>
            {editing ? (
              <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ customer: { name: form.name, phone: form.phone, altPhone: form.altPhone || '', district: form.district, area: form.area, address: form.address, note: form.note || '' } }); }}>
                <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <Input label="Alt phone" value={form.altPhone ?? ''} onChange={(e) => setForm({ ...form, altPhone: e.target.value })} />
                <Select label="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select>
                <Input label="Area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
                <Textarea label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <Button type="submit" loading={save.isPending}>Save changes</Button>
              </form>
            ) : (
              <div className="grid gap-3 text-sm">
                <p className="text-base font-semibold">{c.name}</p>
                <p>{c.phone}{c.altPhone && <span className="text-muted"> / {c.altPhone}</span>}</p>
                <p>{c.address}<br />{c.area}, {c.district}</p>
                {c.note && <p className="rounded-xs bg-ink/5 p-3 italic">“{c.note}”</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <a href={`tel:${c.phone}`}><Button size="sm" variant="outline"><Phone size={14} />Call</Button></a>
                  <a href={`https://wa.me/${intl(c.phone)}?text=${encodeURIComponent(`Hi ${c.name}, this is Soul Outfits about your order ${o.orderNumber}.`)}`} target="_blank" rel="noreferrer"><Button size="sm" variant="outline"><MessageCircle size={14} />WhatsApp</Button></a>
                </div>
              </div>
            )}
          </Card>

          <Card title="Internal notes">
            <Textarea label="Visible to staff only" rows={3} value={adminNotes ?? o.adminNotes ?? ''} onChange={(e) => setAdminNotes(e.target.value)} />
            <Button className="mt-3" size="sm" variant="outline" loading={save.isPending} disabled={adminNotes === null} onClick={() => save.mutate({ adminNotes })}>Save note</Button>
          </Card>
        </div>
      </div>
    </>
  );
}

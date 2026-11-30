import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { Button, Input } from '@/shared/ui';
import { api, ApiError, assetUrl } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { useSeo } from '@/shared/hooks/useSeo';
import { cn } from '@/shared/lib/cn';
import { normalizePhone } from '@/features/checkout/schema';

const STEPS = [['pending', 'Order placed'], ['confirmed', 'Confirmed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']] as const;

export default function TrackPage() {
  useSeo({ title: 'Track your order' });
  const [sp, setSp] = useSearchParams();
  const [num, setNum] = useState(sp.get('orderNumber') ?? '');
  const [phone, setPhone] = useState(sp.get('phone') ?? '');
  const on = sp.get('orderNumber'), ph = sp.get('phone');
  const q = useQuery({
    queryKey: ['track', on, ph], enabled: !!on && !!ph, retry: false,
    queryFn: async () => (await api.get<any>(`/orders/track?orderNumber=${encodeURIComponent(on!)}&phone=${encodeURIComponent(normalizePhone(ph!))}`)).data,
  });
  const o = q.data;
  const stepIdx = o ? STEPS.findIndex(([s]) => s === o.status) : -1;
  const stopped = o && (o.status === 'cancelled' || o.status === 'returned');
  const when = (s: string) => o?.statusHistory.find((h: any) => h.status === s)?.at;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 lg:py-20">
      <p className="label-caps text-muted">Order tracking</p>
      <h1 className="display-lg mt-3">Where's my order?</h1>
      <form className="mt-8 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); setSp({ orderNumber: num.trim().toUpperCase(), phone: phone.trim() }); }}>
        <Input label="Order number" placeholder="SO-24101" value={num} onChange={(e) => setNum(e.target.value)} required />
        <Input label="Phone used" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <Button type="submit" size="lg" loading={q.isFetching}>Track</Button>
      </form>

      {q.isError && <p role="alert" className="mt-8 text-danger">{q.error instanceof ApiError && q.error.status === 404 ? 'No order found for that number and phone. Check both and try again.' : q.error instanceof ApiError && q.error.status === 400 ? 'Enter a valid order number and mobile number.' : 'Could not look that up. Try again.'}</p>}

      {o && (
        <div className="mt-12">
          <div className="flex items-baseline justify-between"><p className="numeral text-3xl">{o.orderNumber}</p><p className="label-caps text-muted">{new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
          {stopped ? (
            <p className="hairline mt-6 rounded-xs p-4">This order was <b>{o.status}</b>. Call us if you have questions.</p>
          ) : (
            <ol className="mt-8" aria-label="Order progress">
              {STEPS.map(([s, label], i) => {
                const done = i <= stepIdx, at = when(s);
                return (
                  <li key={s} className="relative flex gap-4 pb-8 last:pb-0" aria-current={i === stepIdx ? 'step' : undefined}>
                    {i < STEPS.length - 1 && <span aria-hidden className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px', i < stepIdx ? 'bg-brass' : 'bg-fg/15')} />}
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full border', done ? 'border-brass bg-brass text-ink' : 'border-fg/25 text-muted')}>{done ? <Check size={16} /> : <span className="text-xs">{i + 1}</span>}</span>
                    <div><p className={cn('font-semibold', !done && 'text-muted')}>{label}</p>{at && <p className="text-sm text-muted">{new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>}</div>
                  </li>
                );
              })}
            </ol>
          )}
          <ul className="hairline-t mt-10 divide-y divide-line">{o.items.map((i: any, k: number) => (
            <li key={k} className="flex items-center gap-3 py-3 text-sm">{i.image && <img src={assetUrl(i.image)} alt="" width={44} height={55} className="aspect-[4/5] rounded-xs object-cover" />}<span className="flex-1"><b className="font-semibold">{i.name}</b><span className="block text-muted">{i.color} · {i.size} · ×{i.quantity}</span></span><span className="tabular-nums">{formatPrice(i.lineTotal)}</span></li>))}</ul>
          <dl className="hairline-t grid gap-1 pt-4 text-sm"><div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{formatPrice(o.deliveryCharge)}</dd></div><div className="flex justify-between font-semibold"><dt>Pay on delivery</dt><dd>{formatPrice(o.total)}</dd></div></dl>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input, Select, Textarea, toast } from '@/shared/ui';
import { api, ApiError, assetUrl } from '@/shared/lib/apiClient';
import { DISTRICTS } from '@/shared/lib/districts';
import { formatPrice } from '@/shared/lib/formatPrice';
import { useSeo } from '@/shared/hooks/useSeo';
import { useCart } from '@/features/cart/store';
import { useCartLines } from '@/features/cart/useCartLines';
import { checkoutSchema, type CheckoutInput, type CheckoutValues } from './schema';

const SAVED = 'so-customer';
const load = (): Partial<CheckoutInput> => { try { return JSON.parse(localStorage.getItem(SAVED) || '{}'); } catch { return {}; } };

export default function CheckoutPage() {
  useSeo({ title: 'Checkout' });
  const nav = useNavigate();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const { lines, subtotal, threshold, settings, hasUnavailable, isLoading } = useCartLines();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm<CheckoutInput, unknown, CheckoutValues>({ resolver: zodResolver(checkoutSchema), defaultValues: { district: '' as never, ...load() }, mode: 'onTouched' });
  const district = watch('district');
  const zone = district ? (district === 'Dhaka' ? 'insideDhaka' : 'outsideDhaka') : null;
  const free = threshold != null && threshold > 0 && subtotal >= threshold;
  const delivery = zone && settings ? (free ? 0 : settings.deliveryCharges[zone]) : null;
  const total = subtotal + (delivery ?? 0);

  useEffect(() => { if (!items.length && !submitting) nav('/cart', { replace: true }); }, [items.length, submitting, nav]);

  const onSubmit = async (v: CheckoutValues) => {
    setSubmitting(true);
    try {
      const { data } = await api.post<any>('/orders', {
        items: items.map((i) => ({ productId: i.productId, color: i.color, size: i.size, quantity: i.quantity })),
        customer: { name: v.name, phone: v.phone, altPhone: v.altPhone || undefined, district: v.district, area: v.area, address: v.address, note: v.note || undefined },
      });
      localStorage.setItem(SAVED, JSON.stringify({ name: v.name, phone: v.phone, altPhone: v.altPhone, district: v.district, area: v.area, address: v.address }));
      sessionStorage.setItem('so-last-order', JSON.stringify({ ...data, phone: v.phone }));
      clear();
      nav(`/order/${data.orderNumber}`, { replace: true, state: { order: data } });
    } catch (e) {
      setSubmitting(false);
      if (e instanceof ApiError) {
        const fields = (e.details as any)?.fieldErrors?.customer;
        if (e.status === 400 && fields) setError('root', { message: 'Please check the highlighted fields.' });
        toast(e.status === 409 ? `${e.message}. Please update your cart.` : e.message, { tone: 'error' });
      } else toast('Could not place your order. Check your connection and try again.', { tone: 'error' });
    }
  };
  if (!items.length) return null;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 lg:px-10 lg:py-16">
      <p className="label-caps text-muted"><Link to="/cart" className="hover:text-fg">Cart</Link> / Checkout</p>
      <h1 className="display-lg mt-3">Where should we send it?</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid content-start gap-5 sm:grid-cols-2" aria-label="Delivery details">
          <Input className="sm:col-span-2" label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <Input label="Phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" error={errors.phone?.message} {...register('phone')} />
          <Input label="Alternate phone (optional)" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" error={errors.altPhone?.message} {...register('altPhone')} />
          <Select label="District" error={errors.district?.message} {...register('district')}>
            <option value="">Select district</option>{DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
          <Input label="Area / Thana" autoComplete="address-level2" error={errors.area?.message} {...register('area')} />
          <Textarea className="sm:col-span-2" label="Full address" autoComplete="street-address" placeholder="House, road, block, landmark" error={errors.address?.message} {...register('address')} />
          <Textarea className="sm:col-span-2" label="Note (optional)" rows={2} placeholder="Delivery time, gate code, anything useful" error={errors.note?.message} {...register('note')} />
          {errors.root && <p role="alert" className="text-sm text-danger sm:col-span-2">{errors.root.message}</p>}
          <div className="sm:col-span-2">
            <Button type="submit" size="lg" variant="brass" full loading={submitting} disabled={hasUnavailable || isLoading}>Place order · {formatPrice(total)}</Button>
            {hasUnavailable && <p role="alert" className="mt-3 text-sm text-danger">An item in your cart is no longer available. <Link to="/cart" className="underline">Review cart</Link></p>}
            <p className="mt-3 text-center text-sm text-muted">Cash on delivery. No payment now.</p>
          </div>
        </form>

        <aside className="hairline h-fit rounded-xs bg-surface p-6 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="label-caps">Order summary</h2>
          <ul className="mt-4 divide-y divide-line">
            {lines.map(({ item: i, unitPrice, unavailable }) => (
              <li key={i.key} className="grid grid-cols-[56px_1fr_auto] gap-3 py-3">
                {i.image ? <img src={assetUrl(i.image)} alt="" width={56} height={70} className="aspect-[4/5] rounded-xs object-cover" /> : <div className="skeleton aspect-[4/5]" />}
                <div className="min-w-0 text-sm"><p className="font-semibold leading-tight">{i.name}</p><p className="text-muted">{i.color} · {i.size} · ×{i.quantity}</p>{unavailable && <p className="text-danger">Unavailable</p>}</div>
                <p className="text-sm font-semibold tabular-nums">{formatPrice(unitPrice * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="hairline-t mt-2 grid gap-2 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery {zone && <span>({zone === 'insideDhaka' ? 'inside Dhaka' : 'outside Dhaka'})</span>}</dt><dd className="tabular-nums" aria-live="polite">{delivery === null ? 'Choose district' : delivery === 0 ? 'Free' : formatPrice(delivery)}</dd></div>
            <div className="hairline-t mt-2 flex items-baseline justify-between pt-3"><dt className="label-caps">Pay on delivery</dt><dd className="text-xl font-semibold tabular-nums">{formatPrice(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

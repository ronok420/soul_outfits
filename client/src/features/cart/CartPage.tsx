import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';
import { formatPrice } from '@/shared/lib/formatPrice';
import { useSeo } from '@/shared/hooks/useSeo';
import { CartLine } from './CartLine';
import { DeliveryEstimate, FreeDeliveryBar } from './CartSummary';
import { useCartLines } from './useCartLines';

export default function CartPage() {
  useSeo({ title: 'Your cart' });
  const { lines, subtotal, threshold, remaining, settings, hasUnavailable } = useCartLines();
  if (!lines.length) {
    return (
      <section className="mx-auto grid max-w-xl place-items-center gap-5 px-6 py-28 text-center"><p className="numeral text-8xl text-muted">0</p><h1 className="display-md">Your cart is empty.</h1><p className="text-muted">Pick something you'll wear on repeat.</p><Link to="/shop"><Button size="lg" variant="brass">Browse the collection</Button></Link></section>
    );
  }
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 lg:px-10 lg:py-16">
      <h1 className="display-lg">Your cart</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <ul className="hairline-t divide-y divide-line">{lines.map((l) => <CartLine key={l.item.key} line={l} />)}</ul>
        <aside className="hairline h-fit rounded-xs bg-surface p-6 lg:sticky lg:top-24">
          <h2 className="label-caps">Summary</h2>
          <div className="mt-5"><FreeDeliveryBar threshold={threshold} remaining={remaining} subtotal={subtotal} /></div>
          <dl className="grid gap-2 text-sm"><div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div><div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-muted">Set at checkout</dd></div></dl>
          {settings && <div className="mt-4"><DeliveryEstimate inside={settings.deliveryCharges.insideDhaka} outside={settings.deliveryCharges.outsideDhaka} /></div>}
          <Link to="/checkout"><Button className="mt-6" full size="lg" variant="brass" disabled={hasUnavailable}>Checkout</Button></Link>
          {hasUnavailable && <p role="alert" className="mt-3 text-sm text-danger">Fix unavailable items to continue.</p>}
          <p className="mt-4 text-center text-xs text-muted">Pay when your order arrives.</p>
        </aside>
      </div>
    </div>
  );
}

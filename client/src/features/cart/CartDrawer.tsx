import { Link } from 'react-router-dom';
import { Button, Sheet } from '@/shared/ui';
import { formatPrice } from '@/shared/lib/formatPrice';
import { cartCount, useCart } from './store';
import { CartLine } from './CartLine';
import { DeliveryEstimate, FreeDeliveryBar } from './CartSummary';
import { useCartLines } from './useCartLines';

export function CartDrawer() {
  const { open, setOpen, items } = useCart();
  const { lines, subtotal, threshold, remaining, settings, hasUnavailable } = useCartLines();
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onClose={close} title={`Your cart (${cartCount(items)})`}
      footer={items.length > 0 && (
        <div>
          <div className="mb-3 flex items-baseline justify-between"><span className="label-caps text-muted">Subtotal</span><span className="text-xl font-semibold tabular-nums">{formatPrice(subtotal)}</span></div>
          <Link to="/checkout" onClick={close}><Button full size="lg" variant="brass" disabled={hasUnavailable}>Checkout · Cash on delivery</Button></Link>
          <Link to="/cart" onClick={close} className="label-caps mt-3 block text-center text-muted underline underline-offset-4 hover:text-fg">View cart</Link>
        </div>
      )}>
      {items.length === 0 ? (
        <div className="grid place-items-center gap-4 py-16 text-center"><p className="display-md">Nothing here yet.</p><p className="text-muted">Pick something you'll wear on repeat.</p><Link to="/shop" onClick={close}><Button variant="outline">Browse the collection</Button></Link></div>
      ) : (
        <>
          <FreeDeliveryBar threshold={threshold} remaining={remaining} subtotal={subtotal} />
          <ul className="divide-y divide-line">{lines.map((l) => <CartLine key={l.item.key} line={l} onNavigate={close} />)}</ul>
          {settings && <div className="mt-4"><DeliveryEstimate inside={settings.deliveryCharges.insideDhaka} outside={settings.deliveryCharges.outsideDhaka} /></div>}
        </>
      )}
    </Sheet>
  );
}

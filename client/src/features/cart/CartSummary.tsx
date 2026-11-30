import { formatPrice } from '@/shared/lib/formatPrice';

export function FreeDeliveryBar({ threshold, remaining, subtotal }: { threshold: number | null; remaining: number; subtotal: number }) {
  if (!threshold) return null;
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div className="mb-4">
      <p className="text-sm">{remaining > 0 ? <>Add <b>{formatPrice(remaining)}</b> more for free delivery</> : <b>You've unlocked free delivery</b>}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-fg/12" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}><div className="h-full bg-brass transition-all duration-500" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
export function DeliveryEstimate({ inside, outside }: { inside: number; outside: number }) {
  return <p className="text-sm text-muted">Delivery {formatPrice(inside)} inside Dhaka, {formatPrice(outside)} outside. Final charge is set at checkout.</p>;
}

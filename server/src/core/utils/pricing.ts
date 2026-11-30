export type Zone = 'insideDhaka' | 'outsideDhaka';
export interface DeliverySettings {
  deliveryCharges: { insideDhaka: number; outsideDhaka: number };
  freeDeliveryThreshold?: number | null;
}
export const lineTotal = (unit: number, qty: number) => unit * qty;
export function computeTotals(lines: { unitPrice: number; quantity: number }[], zone: Zone, s: DeliverySettings) {
  const subtotal = lines.reduce((n, l) => n + lineTotal(l.unitPrice, l.quantity), 0);
  const free = s.freeDeliveryThreshold && s.freeDeliveryThreshold > 0 && subtotal >= s.freeDeliveryThreshold;
  const deliveryCharge = free ? 0 : s.deliveryCharges[zone];
  return { subtotal, deliveryCharge, total: subtotal + deliveryCharge };
}

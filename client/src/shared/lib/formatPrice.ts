/** BDT with Latin digits, no decimals: 1890 -> "৳1,890" */
export const formatPrice = (n: number) => '৳' + Math.round(n).toLocaleString('en-US');
export const lineTotal = (unit: number, qty: number) => unit * qty;
export function computeTotals(lines: { unitPrice: number; quantity: number }[], deliveryCharge: number) {
  const subtotal = lines.reduce((n, l) => n + lineTotal(l.unitPrice, l.quantity), 0);
  return { subtotal, deliveryCharge, total: subtotal + deliveryCharge };
}

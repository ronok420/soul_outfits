import { Order } from './order.model.js';
import { buildFilter } from './order.service.js';
import { getSettings } from '../settings/settings.service.js';
import { AppError } from '../../core/errors/AppError.js';

const h = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const tk = (n: number) => '৳' + Number(n).toLocaleString('en-US');

export async function invoiceHtml(id: string) {
  const o = await Order.findById(id).lean();
  if (!o) throw AppError.notFound('Order not found');
  const s = await getSettings();
  const rows = o.items.map((i: any) => `<tr><td>${h(i.name)}<br><small>${h(i.color)} / ${h(i.size)}</small></td><td class=r>${i.quantity}</td><td class=r>${tk(i.unitPrice)}</td><td class=r>${tk(i.lineTotal)}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${h(o.orderNumber)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:22px;letter-spacing:.2em;margin:0}
table{width:100%;border-collapse:collapse;margin:16px 0}th,td{padding:8px 6px;border-bottom:1px solid #ccc;text-align:left}.r{text-align:right}
.row{display:flex;justify-content:space-between;gap:24px}.tot td{border:0}small{color:#555}@media print{button{display:none}}</style></head><body>
<button onclick="print()">Print</button>
<div class=row><div><h1>SOUL OUTFITS</h1><small>${h(s.address)} ${h(s.storePhone)}</small></div><div class=r><b>${h(o.orderNumber)}</b><br>${new Date(o.createdAt).toLocaleString('en-GB')}<br>Cash on Delivery</div></div><hr>
<p><b>${h(o.customer?.name)}</b><br>${h(o.customer?.phone)}${o.customer?.altPhone ? ' / ' + h(o.customer.altPhone) : ''}<br>${h(o.customer?.address)}, ${h(o.customer?.area)}, ${h(o.customer?.district)}${o.customer?.note ? '<br><i>Note: ' + h(o.customer.note) + '</i>' : ''}</p>
<table><thead><tr><th>Item</th><th class=r>Qty</th><th class=r>Price</th><th class=r>Total</th></tr></thead><tbody>${rows}</tbody>
<tfoot><tr class=tot><td colspan=3 class=r>Subtotal</td><td class=r>${tk(o.subtotal!)}</td></tr><tr class=tot><td colspan=3 class=r>Delivery</td><td class=r>${tk(o.deliveryCharge!)}</td></tr><tr class=tot><td colspan=3 class=r><b>Collect on delivery</b></td><td class=r><b>${tk(o.total!)}</b></td></tr></tfoot></table>
</body></html>`;
}

const csvCell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralize spreadsheet formulas
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export async function exportCsv(q: any) {
  const orders = await Order.find(buildFilter(q)).sort({ createdAt: -1 }).limit(5000).lean();
  const head = ['Order', 'Date', 'Status', 'Name', 'Phone', 'District', 'Area', 'Address', 'Items', 'Subtotal', 'Delivery', 'Total'];
  const lines = orders.map((o: any) => [
    o.orderNumber, new Date(o.createdAt).toISOString(), o.status, o.customer?.name, o.customer?.phone, o.customer?.district, o.customer?.area, o.customer?.address,
    o.items.map((i: any) => `${i.name} ${i.color}/${i.size} x${i.quantity}`).join('; '), o.subtotal, o.deliveryCharge, o.total,
  ].map(csvCell).join(','));
  return [head.join(','), ...lines].join('\n');
}

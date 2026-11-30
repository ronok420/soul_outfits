import { Order, Counter, type OrderStatus } from './order.model.js';
import { Product } from '../products/product.model.js';
import { getSettings } from '../settings/settings.service.js';
import { AppError } from '../../core/errors/AppError.js';
import { computeTotals } from '../../core/utils/pricing.js';
import { zoneForDistrict } from '../../core/utils/districts.js';

type InItem = { productId: string; color: string; size: string; quantity: number };

async function nextOrderNumber() {
  const c = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return `SO-${24100 + (c!.seq ?? 1)}`;
}

/** Atomically take stock; returns snapshot lines. Rolls back everything taken on any failure. */
async function reserve(items: InItem[]) {
  const taken: InItem[] = [];
  const lines: any[] = [];
  const rollback = () => Promise.all(taken.map((t) => release([t])));
  try {
    for (const it of items) {
      const p = await Product.findOne({ _id: it.productId, isActive: true, deletedAt: null }).lean();
      const v = p?.variants.find((x) => x.colorName === it.color);
      if (!p || !v) throw AppError.badRequest('A product in your cart is no longer available', { productId: it.productId });
      const s = v.sizes.find((x) => x.size === it.size);
      if (!s) throw AppError.badRequest(`${p.name} (${it.color}) is not available in size ${it.size}`);
      const r = await Product.updateOne(
        { _id: p._id, variants: { $elemMatch: { colorName: it.color, sizes: { $elemMatch: { size: it.size, stock: { $gte: it.quantity } } } } } },
        { $inc: { 'variants.$[v].sizes.$[s].stock': -it.quantity } },
        { arrayFilters: [{ 'v.colorName': it.color }, { 's.size': it.size }], timestamps: false },
      );
      // matchedCount (not modifiedCount): the stock guard is part of the filter, so no match = not enough stock
      if (r.matchedCount !== 1) throw AppError.conflict(`${p.name} (${it.color}, ${it.size}) is out of stock`, { productId: it.productId, color: it.color, size: it.size });
      taken.push(it);
      const img = v.images.find((i) => i.type === 'main') ?? v.images[0];
      const unitPrice = p.basePrice; // server-side price, never from client
      lines.push({
        productId: p._id, name: p.name, slug: p.slug, color: it.color, size: it.size, unitPrice,
        quantity: it.quantity, lineTotal: unitPrice * it.quantity,
        image: img?.files?.find((f) => (f.width ?? 0) >= 480)?.webp ?? img?.files?.[0]?.webp,
      });
    }
  } catch (e) { await rollback(); throw e; }
  return { lines, release: rollback };
}
async function release(items: { productId: any; color: string; size: string; quantity: number }[]) {
  for (const it of items) {
    await Product.updateOne({ _id: it.productId }, { $inc: { 'variants.$[v].sizes.$[s].stock': it.quantity } }, { arrayFilters: [{ 'v.colorName': it.color }, { 's.size': it.size }], timestamps: false });
  }
}

export async function createOrder(input: { items: InItem[]; customer: any; source: 'web' | 'whatsapp' }, ip?: string) {
  // merge duplicate lines
  const merged = new Map<string, InItem>();
  for (const i of input.items) {
    const k = `${i.productId}|${i.color}|${i.size}`;
    const e = merged.get(k);
    merged.set(k, e ? { ...e, quantity: Math.min(10, e.quantity + i.quantity) } : { ...i });
  }
  const settings = await getSettings();
  const { lines } = await reserve([...merged.values()]);
  const zone = zoneForDistrict(input.customer.district);
  const totals = computeTotals(lines, zone, settings.toObject() as any);
  const dup = await Order.countDocuments({ 'customer.phone': input.customer.phone, createdAt: { $gte: new Date(Date.now() - 24 * 3600_000) }, status: { $ne: 'cancelled' } });
  try {
    return await Order.create({
      orderNumber: await nextOrderNumber(),
      items: lines, customer: { ...input.customer, altPhone: input.customer.altPhone || undefined },
      deliveryZone: zone, ...totals, status: 'pending',
      statusHistory: [{ status: 'pending', at: new Date(), by: 'customer', note: 'Order placed' }],
      source: input.source, ip, flags: { duplicateCount: dup },
    });
  } catch (e) { await release(lines); throw e; }
}

const publicOrder = (o: any) => ({
  orderNumber: o.orderNumber, status: o.status, statusHistory: o.statusHistory.map((h: any) => ({ status: h.status, at: h.at })),
  items: o.items, subtotal: o.subtotal, deliveryCharge: o.deliveryCharge, total: o.total, createdAt: o.createdAt,
  customer: { name: o.customer.name, district: o.customer.district, area: o.customer.area },
});
export async function track(orderNumber: string, phone: string) {
  const o = await Order.findOne({ orderNumber, 'customer.phone': phone }).lean();
  if (!o) throw AppError.notFound('No order found for that number and phone');
  return publicOrder(o);
}
export const publicConfirmation = publicOrder;

// ---------- admin ----------
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function buildFilter(q: any) {
  const f: any = {};
  if (q.status) f.status = q.status;
  if (q.from || q.to) f.createdAt = { ...(q.from && { $gte: new Date(q.from) }), ...(q.to && { $lte: new Date(new Date(q.to).getTime() + 86400_000 - 1) }) };
  if (q.q) { const r = new RegExp(esc(q.q), 'i'); f.$or = [{ orderNumber: r }, { 'customer.phone': r }, { 'customer.name': r }]; }
  return f;
}
export async function listAdmin(q: any) {
  const f = buildFilter(q);
  const [items, total, counts] = await Promise.all([
    Order.find(f).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
    Order.countDocuments(f),
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  return { items, total, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) };
}
export async function getAdmin(id: string) {
  const o = await Order.findById(id).lean();
  if (!o) throw AppError.notFound('Order not found');
  const sameDay = await Order.countDocuments({ 'customer.phone': o.customer?.phone, _id: { $ne: o._id }, createdAt: { $gte: new Date(+new Date(o.createdAt) - 24 * 3600_000) } });
  await Order.updateOne({ _id: id }, { seenByAdmin: true });
  return { ...o, duplicateWarning: sameDay > 0 ? `${sameDay} other order(s) from this phone within 24h` : null };
}

const FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [], returned: [],
};
export async function changeStatus(id: string, status: OrderStatus, adminName: string, note?: string) {
  const o = await Order.findById(id);
  if (!o) throw AppError.notFound('Order not found');
  if (o.status === status) return o;
  if (!FLOW[o.status as OrderStatus].includes(status)) throw AppError.badRequest(`Cannot move order from ${o.status} to ${status}`);
  if (status === 'cancelled' || status === 'returned') await release(o.items as any);
  o.status = status;
  o.statusHistory.push({ status, at: new Date(), by: adminName, note });
  await o.save();
  return o;
}
export async function bulkStatus(ids: string[], status: OrderStatus, adminName: string, note?: string) {
  const results = [];
  for (const id of ids) {
    try { await changeStatus(id, status, adminName, note); results.push({ id, ok: true }); }
    catch (e: any) { results.push({ id, ok: false, error: e.message }); }
  }
  return results;
}
export async function editOrder(id: string, patch: any, adminName: string) {
  const o = await Order.findById(id);
  if (!o) throw AppError.notFound('Order not found');
  if (patch.adminNotes !== undefined) o.adminNotes = patch.adminNotes;
  if (patch.customer) {
    Object.assign(o.customer as any, patch.customer);
    if (patch.customer.district) o.deliveryZone = zoneForDistrict(patch.customer.district);
  }
  if (patch.items) {
    if (!['pending', 'confirmed'].includes(o.status)) throw AppError.badRequest('Items can only be edited before shipping');
    const { lines } = await reserve(patch.items); // take new first; failure leaves old order intact
    await release(o.items as any);
    o.set('items', lines);
  }
  if (patch.items || patch.customer?.district) {
    const settings = await getSettings();
    const t = computeTotals(o.items as any, o.deliveryZone as any, settings.toObject() as any);
    o.subtotal = t.subtotal; o.deliveryCharge = t.deliveryCharge; o.total = t.total;
  }
  o.statusHistory.push({ status: o.status, at: new Date(), by: adminName, note: 'Order edited' });
  await o.save();
  return o;
}

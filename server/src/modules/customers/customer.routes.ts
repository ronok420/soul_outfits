import { Router } from 'express';
import { requireAuth } from '../../core/middleware/auth.js';
import { ok } from '../../core/utils/respond.js';
import { Order } from '../orders/order.model.js';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const adminCustomerRouter = Router()
  .use(requireAuth)
  .get('/', async (req, res) => {
    const q = String(req.query.q ?? '').slice(0, 60);
    const page = Math.max(1, Number(req.query.page) || 1), limit = 20;
    const match: any = q ? { $or: [{ 'customer.phone': new RegExp(esc(q)) }, { 'customer.name': new RegExp(esc(q), 'i') }] } : {};
    const grouped = await Order.aggregate([
      { $match: match }, { $sort: { createdAt: -1 } },
      { $group: { _id: '$customer.phone', name: { $first: '$customer.name' }, district: { $first: '$customer.district' }, address: { $first: '$customer.address' },
          orderCount: { $sum: 1 }, totalSpent: { $sum: { $cond: [{ $in: ['$status', ['cancelled', 'returned']] }, 0, '$total'] } }, lastOrder: { $first: '$createdAt' } } },
      { $sort: { lastOrder: -1 } },
      { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'n' }] } },
    ]);
    const total = grouped[0]?.total[0]?.n ?? 0;
    ok(res, (grouped[0]?.items ?? []).map((c: any) => ({ phone: c._id, ...c, _id: undefined })), { page, limit, total, pages: Math.ceil(total / limit) });
  })
  .get('/:phone/orders', async (req, res) => ok(res, await Order.find({ 'customer.phone': String(req.params.phone) }).sort({ createdAt: -1 }).limit(100).lean()));

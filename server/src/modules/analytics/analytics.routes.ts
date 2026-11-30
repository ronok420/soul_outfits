import { Router } from 'express';
import { requireAuth } from '../../core/middleware/auth.js';
import { ok } from '../../core/utils/respond.js';
import { Order } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';

const DAY = 86400_000;
export const adminAnalyticsRouter = Router()
  .use(requireAuth)
  .get('/summary', async (req, res) => {
    const range = String(req.query.range ?? '7d');
    const days = range === 'today' ? 1 : range === '30d' ? 30 : 7;
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setTime(start.getTime() - (days - 1) * DAY);
    const live = { status: { $nin: ['cancelled', 'returned'] } };
    const [tot, byStatus, daily, top, pending, latest, lowStock] = await Promise.all([
      Order.aggregate([{ $match: { createdAt: { $gte: start }, ...live } }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { createdAt: { $gte: start }, ...live } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Dhaka' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Order.aggregate([{ $match: { createdAt: { $gte: start }, ...live } }, { $unwind: '$items' }, { $group: { _id: '$items.name', units: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } }, { $sort: { units: -1 } }, { $limit: 5 }]),
      Order.countDocuments({ status: 'pending' }),
      Order.find().sort({ createdAt: -1 }).limit(8).select('orderNumber customer.name total status createdAt').lean(),
      Product.aggregate([{ $match: { deletedAt: null } }, { $unwind: '$variants' }, { $unwind: '$variants.sizes' }, { $match: { 'variants.sizes.stock': { $lte: 5 } } },
        { $project: { name: 1, color: '$variants.colorName', size: '$variants.sizes.size', stock: '$variants.sizes.stock' } }, { $sort: { stock: 1 } }, { $limit: 20 }]),
    ]);
    const revenue = tot[0]?.revenue ?? 0, orders = tot[0]?.orders ?? 0;
    ok(res, {
      range, revenue, orders, aov: orders ? Math.round(revenue / orders) : 0, pending,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
      daily: daily.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders })),
      topProducts: top.map((t) => ({ name: t._id, units: t.units, revenue: t.revenue })), latest, lowStock,
    });
  });

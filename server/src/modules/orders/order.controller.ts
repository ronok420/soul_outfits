import type { RequestHandler } from 'express';
import { Admin } from '../auth/admin.model.js';
import { ok } from '../../core/utils/respond.js';
import * as svc from './order.service.js';
import * as extras from './order.extras.js';

const adminName = async (req: any) => (await Admin.findById(req.admin.id).lean())?.name ?? 'admin';

export const create: RequestHandler = async (req, res) => ok(res, svc.publicConfirmation(await svc.createOrder(req.body, req.ip)), undefined, 201);
export const track: RequestHandler = async (req, res) => { const q = req.query as any; ok(res, await svc.track(q.orderNumber, q.phone)); };
export const list: RequestHandler = async (req, res) => {
  const q = req.query as any; const r = await svc.listAdmin(q);
  ok(res, r.items, { page: q.page, limit: q.limit, total: r.total, pages: Math.ceil(r.total / q.limit), counts: r.counts });
};
export const get: RequestHandler = async (req, res) => ok(res, await svc.getAdmin(String(req.params.id)));
export const setStatus: RequestHandler = async (req, res) => ok(res, await svc.changeStatus(String(req.params.id), req.body.status, await adminName(req), req.body.note));
export const bulk: RequestHandler = async (req, res) => ok(res, await svc.bulkStatus(req.body.ids, req.body.status, await adminName(req), req.body.note));
export const edit: RequestHandler = async (req, res) => ok(res, await svc.editOrder(String(req.params.id), req.body, await adminName(req)));
export const invoice: RequestHandler = async (req, res) => { res.type('html').send(await extras.invoiceHtml(String(req.params.id))); };
export const exportCsv: RequestHandler = async (req, res) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
  res.send('﻿' + (await extras.exportCsv(req.query)));
};
export const newCount: RequestHandler = async (_req, res) => {
  const { Order } = await import('./order.model.js');
  ok(res, { unseen: await Order.countDocuments({ seenByAdmin: false, status: 'pending' }), pending: await Order.countDocuments({ status: 'pending' }) });
};

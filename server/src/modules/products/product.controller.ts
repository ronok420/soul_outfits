import type { RequestHandler } from 'express';
import { ok } from '../../core/utils/respond.js';
import * as svc from './product.service.js';

const pid = (r: any) => String(r.params.id);
const pageMeta = (q: any, total: number) => ({ page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) });

export const list: RequestHandler = async (req, res) => { const q = req.query as any; const r = await svc.listPublic(q); ok(res, r.items, pageMeta(q, r.total)); };
export const bySlug: RequestHandler = async (req, res) => ok(res, await svc.getBySlug(String(req.params.slug)));
export const adminList: RequestHandler = async (req, res) => { const q = req.query as any; const r = await svc.listAdmin(q); ok(res, r.items, pageMeta(q, r.total)); };
export const adminGet: RequestHandler = async (req, res) => ok(res, await svc.getAdmin(pid(req)));
export const create: RequestHandler = async (req, res) => ok(res, await svc.create(req.body), undefined, 201);
export const update: RequestHandler = async (req, res) => ok(res, await svc.update(pid(req), req.body));
export const remove: RequestHandler = async (req, res) => { await svc.softDelete(pid(req)); ok(res, { removed: true }); };
export const duplicate: RequestHandler = async (req, res) => ok(res, await svc.duplicate(pid(req)), undefined, 201);
export const addVariant: RequestHandler = async (req, res) => ok(res, await svc.addVariant(pid(req), req.body), undefined, 201);
export const updateVariant: RequestHandler = async (req, res) => ok(res, await svc.updateVariant(pid(req), String(req.params.vid), req.body));
export const removeVariant: RequestHandler = async (req, res) => ok(res, await svc.removeVariant(pid(req), String(req.params.vid)));
export const addImages: RequestHandler = async (req, res) => ok(res, await svc.addImages(pid(req), String(req.params.vid), req.body.type, (req.files as Express.Multer.File[]) ?? []), undefined, 201);
export const reorderImages: RequestHandler = async (req, res) => ok(res, await svc.reorderImages(pid(req), String(req.params.vid), req.body.order));
export const updateImage: RequestHandler = async (req, res) => ok(res, await svc.updateImage(pid(req), String(req.params.vid), Number(req.params.idx), req.body));
export const removeImage: RequestHandler = async (req, res) => ok(res, await svc.removeImage(pid(req), String(req.params.vid), Number(req.params.idx)));

import type { RequestHandler } from 'express';
import { ok } from '../../core/utils/respond.js';
import * as svc from './category.service.js';

export const listPublic: RequestHandler = async (_req, res) => ok(res, await svc.listPublic());
export const listAll: RequestHandler = async (_req, res) => ok(res, await svc.listAll());
export const create: RequestHandler = async (req, res) => ok(res, await svc.create(req.body), undefined, 201);
export const update: RequestHandler = async (req, res) => ok(res, await svc.update(String(req.params.id), req.body));
export const remove: RequestHandler = async (req, res) => { await svc.remove(String(req.params.id)); ok(res, { removed: true }); };
export const reorder: RequestHandler = async (req, res) => ok(res, await svc.reorder(req.body.ids));

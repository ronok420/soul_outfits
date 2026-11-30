import type { RequestHandler } from 'express';
import { ok } from '../../core/utils/respond.js';
import * as svc from './settings.service.js';

export const publicSettings: RequestHandler = async (_req, res) => ok(res, await svc.getPublicSettings());
export const adminGet: RequestHandler = async (_req, res) => ok(res, await svc.getSettings());
export const adminUpdate: RequestHandler = async (req, res) => ok(res, await svc.updateSettings(req.body));

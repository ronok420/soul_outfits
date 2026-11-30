import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';

/**
 * Vercel entry point. The Express app is created once per warm function instance and the MongoDB
 * connection is cached across invocations (a new connection per request would exhaust Atlas's free-tier limit).
 */
const app = createApp();
let connecting: Promise<unknown> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  connecting ??= connectDb().catch((e) => { connecting = null; throw e; });
  try { await connecting; } catch {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable. Try again shortly.' } }));
    return;
  }
  return (app as unknown as (a: IncomingMessage, b: ServerResponse) => void)(req, res);
}

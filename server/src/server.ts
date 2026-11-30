import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { logger } from './core/utils/logger.js';

await connectDb();
createApp().listen(env.PORT, () => logger.info(`api on :${env.PORT}`));

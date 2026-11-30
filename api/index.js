// Vercel serverless function: every /api/*, /uploads/* and /sitemap.xml request is rewritten here (see vercel.json).
// Uses the compiled server (server/dist), produced by `npm run build --workspace server` during the Vercel build.
export { default } from '../server/dist/serverless.js';

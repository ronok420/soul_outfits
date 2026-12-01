/**
 * One command to put the store's photos on Cloudinary and (re)create the catalogue in the database:
 *   npm run seed:cloudinary            asks for confirmation first
 *   npm run seed:cloudinary -- --yes   no question asked
 *   npm run seed:cloudinary -- --photos-only   re-upload photos only (keeps stock, prices, texts)
 * Reads server/.env (or variables already exported in the terminal). STORAGE_PROVIDER is forced to cloudinary here,
 * so you do not need to edit it in .env just for this run.
 */
import 'dotenv/config';
import path from 'node:path';
import readline from 'node:readline/promises';

const fail = (msg: string): never => { console.error(`\n  ✗ ${msg}\n`); process.exit(1); };
const e = process.env;

// 1. friendly checks before anything is touched
const hasThree = !!(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET);
const looksPlaceholder = (v?: string) => !v || /your-|replace-with|<|>/.test(v);
if (!e.CLOUDINARY_URL && !hasThree) fail('Cloudinary is not configured. Put CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in server/.env (cloudinary.com > Settings > API Keys).');
if (hasThree && [e.CLOUDINARY_CLOUD_NAME, e.CLOUDINARY_API_KEY, e.CLOUDINARY_API_SECRET].some(looksPlaceholder)) fail('server/.env still contains a placeholder for CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET. Replace it with your real value.');
if (!e.MONGODB_URI) fail('MONGODB_URI is missing in server/.env.');
process.env.STORAGE_PROVIDER = 'cloudinary';

const photosOnly = process.argv.includes('--photos-only');
const assets = path.resolve(import.meta.dirname, '../../../sweater_photo');
const { default: fs } = await import('node:fs');
if (!fs.existsSync(assets)) fail(`Photo folder not found: ${assets}`);

// 2. load app config (validates the rest of .env), then test the Cloudinary login
await import('../modules/uploads/storage.js');
const { v2: cloudinary } = await import('cloudinary');
const cloud = cloudinary.config().cloud_name;
process.stdout.write(`\n  Checking Cloudinary login (cloud "${cloud}")... `);
try {
  await Promise.race([cloudinary.api.ping(), new Promise((_, rej) => setTimeout(() => rej(new Error('timed out after 20s (no internet?)')), 20_000))]);
  console.log('OK');
}
catch (err: any) {
  console.log('failed');
  const m = String(err?.error?.message ?? err?.message ?? err);
  fail(/cloud_name/i.test(m) ? `Cloudinary says the cloud name "${cloud}" is wrong. (${m})`
    : /api_key|signature|unauthor|401|disabled/i.test(m) || err?.error?.http_code === 401 ? `Cloudinary rejected the API key or secret. Check both are copied exactly. (${m})`
    : `Could not reach Cloudinary: ${m}`);
}

// 3. show what will happen and ask
const { default: mongoose } = await import('mongoose');
const { Product } = await import('../modules/products/product.model.js');
const u = new URL(e.MONGODB_URI!);
const db = `${u.host}${u.pathname}`;
await mongoose.connect(e.MONGODB_URI!, { serverSelectionTimeoutMS: 15000 }).catch((err) => fail(`Could not connect to MongoDB (${db}). If it says "IP not whitelisted", add your IP in Atlas > Network Access.\n    ${String(err.message).slice(0, 140)}`));
const existing = await Product.countDocuments();
await mongoose.disconnect();

console.log(`\n  Photos from : ${assets}`);
console.log(`  Upload to   : Cloudinary cloud "${cloud}" (folder products/)`);
console.log(`  Database    : ${db}  (${existing} product${existing === 1 ? '' : 's'} there now)`);
if (photosOnly) console.log('  PHOTOS ONLY: re-encodes the photos and swaps them into the existing products. Stock, prices, texts and flags are NOT touched.\n');
else {
  console.log('  This will create/refresh the 3 categories and 3 products. It RESETS those products\' photos, stock (20 per size),');
  console.log('  prices and featured flags to the starting values. Edits made in the admin panel to them will be lost.\n');
}
if (!process.argv.includes('--yes')) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question('  Type "yes" to continue: ')).trim().toLowerCase();
  rl.close();
  if (a !== 'yes') fail('Cancelled. Nothing was changed.');
}

// 4. run the importer (same code as import-assets --optimize)
console.log('\n  Converting and uploading photos. This takes several minutes, please wait...\n');
process.argv = [process.argv[0]!, process.argv[1]!, assets, '--optimize', ...(photosOnly ? ['--photos-only'] : [])];
await import('./import-assets.js');

console.log('\n  ✓ Finished. Check: <your API>/api/v1/products  (photo links should start with https://res.cloudinary.com/' + cloud + '/)');
console.log('  New database? Create the admin too:  npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"\n');

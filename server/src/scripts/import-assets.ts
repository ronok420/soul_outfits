import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { processImage } from '../modules/uploads/image.service.js';
import mongoose from 'mongoose';
import { COLORS, groupFiles, parseFile, walk } from './asset-parser.js';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { Product } from '../modules/products/product.model.js';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
const optimize = args.includes('--optimize');
// --photos-only: re-encode + upload the photos and swap them into EXISTING products, leaving stock, prices, texts and flags untouched
const photosOnly = args.includes('--photos-only');
if (!dir) { console.error('usage: tsx src/scripts/import-assets.ts <assets-dir> [--optimize]'); process.exit(1); }
const root = path.resolve(dir);

// Owner-confirmed decisions
const DEFAULT_COLOR_OVERRIDE: Record<string, keyof typeof COLORS> = { 'Collar Sweatshirt': 'lightblack' };
const BASE_PRICE: Record<string, number> = { 'Collar Sweatshirt': 890, 'Zipper Sweatshirt': 890, 'Checked Shirt': 650 };
const CATEGORY_INFO: Record<string, string> = {
  'Collar Sweatshirt': 'A sweatshirt with a collar. Heavy, soft, sharp.',
  'Zipper Sweatshirt': 'Full-zip heavyweight. Layer it or wear it alone.',
  'Checked Shirt': 'Brushed checks with real structure.',
};
const SIZES = ['M', 'L', 'XL']; // XXL not available
const WIDTHS = [480, 960, 1600, 2400];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const files = walk(root);
const parsed = files.map((f) => parseFile(root, f)).filter((x): x is NonNullable<typeof x> => !!x);
for (const f of parsed) {
  const o = DEFAULT_COLOR_OVERRIDE[f.productName];
  if (o && !f.colorName) { f.colorName = COLORS[o]!.name; f.colorHex = COLORS[o]!.hex; }
}
const { products, issues } = groupFiles(parsed);
console.log(`${products.length} products, ${products.reduce((n, p) => n + p.variants.length, 0)} variants. Flags: ${issues.length}`);
issues.forEach((i) => console.log(' -', i));
if (!optimize) { console.log('Dry run. Add --optimize to process + seed.'); process.exit(0); }

// ---- optimize via the shared pipeline (same quality + storage provider as admin uploads) ----
await mongoose.connect(env.MONGODB_URI);
const catDocs = new Map<string, any>();
let sort = 0;
for (const name of photosOnly ? [] : [...new Set(products.map((p) => p.name))]) { // each product line is its own category
  const d = await Category.findOneAndUpdate(
    { slug: slugify(name) },
    { $set: { name, description: CATEGORY_INFO[name] ?? '', sortOrder: sort++, isActive: true } },
    { upsert: true, returnDocument: 'after' },
  );
  catDocs.set(name, d);
}
let ps = 0;
for (const p of products) {
  const pslug = slugify(p.name);
  const variants = [];
  for (const v of p.variants) {
    const images = [];
    for (const im of v.images) {
      const rel = `${pslug}/${slugify(v.colorName)}-${im.type === 'main' ? 'studio' : 'live' + im.order}`;
      console.log('  optimizing', path.basename(im.file));
      const out = await processImage(fs.readFileSync(im.file), `products/${rel}`);
      images.push({ ...out, type: im.type, order: im.order, alt: `${p.name} in ${v.colorName}${im.type === 'live' ? ', worn' : ''}` });
    }
    variants.push({ colorName: v.colorName, colorHex: v.colorHex, images, sizes: SIZES.map((size) => ({ size, stock: 20 })) });
  }
  if (photosOnly) {
    for (const v of variants) {
      const r = await Product.updateOne({ slug: pslug }, { $set: { 'variants.$[v].images': v.images } }, { arrayFilters: [{ 'v.colorName': v.colorName }] });
      console.log(r.matchedCount ? `  photos replaced: ${p.name} / ${v.colorName}` : `  SKIPPED (product not in database): ${p.name}`);
    }
    continue;
  }
  const cat = catDocs.get(p.name);
  await Product.findOneAndUpdate(
    { slug: pslug },
    {
      $set: { name: p.name, category: cat._id, basePrice: BASE_PRICE[p.name] ?? 0, variants, sortOrder: ps++, isActive: true, isNewArrival: true, isFeatured: ps <= 2 },
      $setOnInsert: { description: '', fabric: '', fit: 'Regular', careInstructions: 'Machine wash cold. Do not bleach. Dry in shade.' },
    },
    { upsert: true },
  );
  console.log('seeded', p.name);
}
// cover images: first product main per category
for (const [name, c] of photosOnly ? [] : catDocs) {
  const prod = await Product.findOne({ category: c._id }).lean();
  const main = prod?.variants?.[0]?.images?.find((i: any) => i.type === 'live') ?? prod?.variants?.[0]?.images?.[0];
  const f = (main as any)?.files?.at(-1);
  if (f) await Category.updateOne({ _id: c._id }, { coverImage: f.webp });
  console.log('category', name, '->', f?.webp);
}
await mongoose.disconnect();

// ---- logo + favicons ----
const logo = path.join(root, 'logo.jpeg');
if (args.includes('--logo') && fs.existsSync(logo)) { // opt-in: the final transparent logo in client/public is hand-processed, do not overwrite it by accident
  const pub = path.resolve('../client/public');
  fs.mkdirSync(pub, { recursive: true });
  const k = 2048 / 1932;
  const word = { left: Math.round(250 * k), top: Math.round(670 * k), width: Math.round(1470 * k), height: Math.round(600 * k) };
  await sharp(logo).extract(word).png({ compressionLevel: 9 }).toFile(path.join(pub, 'logo.png'));
  const s = { left: Math.round(270 * k), top: Math.round(690 * k), width: Math.round(380 * k), height: Math.round(380 * k) };
  const mark = sharp(logo).extract({ ...s, left: s.left - 20, top: s.top - 20, width: s.width + 40, height: s.height + 40 });
  for (const n of [16, 32, 48, 180, 192, 512]) {
    await mark.clone().resize(n, n).png().toFile(path.join(pub, n === 180 ? 'apple-touch-icon.png' : n >= 192 ? `icon-${n}.png` : `favicon-${n}.png`));
  }
  console.log('logo + favicons written');
}
console.log('done');

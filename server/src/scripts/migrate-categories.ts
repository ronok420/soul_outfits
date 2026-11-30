// One-off: 3 categories (Collar Sweatshirt, Zipper Sweatshirt, Checked Shirt), no XXL, rename isNew -> isNewArrival.
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { Product } from '../modules/products/product.model.js';
import { slugify } from '../core/utils/slug.js';

await mongoose.connect(env.MONGODB_URI);
const info: Record<string, string> = {
  'Collar Sweatshirt': 'A sweatshirt with a collar. Heavy, soft, sharp.',
  'Zipper Sweatshirt': 'Full-zip heavyweight. Layer it or wear it alone.',
  'Checked Shirt': 'Brushed checks with real structure.',
};
const products = await Product.find();
const keepIds: any[] = [];
let order = 0;
for (const p of products) {
  const cat = await Category.findOneAndUpdate({ slug: slugify(p.name) }, { $set: { name: p.name, description: info[p.name] ?? '', sortOrder: order++, isActive: true } }, { upsert: true, returnDocument: 'after' });
  keepIds.push(cat!._id);
  await Product.collection.updateOne({ _id: p._id }, { $set: { category: cat!._id }, $rename: { isNew: 'isNewArrival' }, $pull: { 'variants.$[].sizes': { size: 'XXL' } } } as any);
  const prod = await Product.findById(p._id).lean();
  const hero = prod?.variants?.[0]?.images?.find((i: any) => i.type === 'live') ?? prod?.variants?.[0]?.images?.[0];
  const f = (hero as any)?.files?.at(-1);
  if (f) await Category.updateOne({ _id: cat!._id }, { coverImage: f.webp });
}
const del = await Category.deleteMany({ _id: { $nin: keepIds } });
console.log('categories now:', (await Category.find().sort({ sortOrder: 1 }).lean()).map((c) => `${c.name} (${c.slug})`), 'removed old:', del.deletedCount);
const check = await Product.find().lean();
console.log(check.map((p) => `${p.name}: ${p.variants.map((v) => v.colorName + '[' + v.sizes.map((s) => s.size).join(',') + ']').join(' ')}`));
await mongoose.disconnect();

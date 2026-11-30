// One-off: first-draft product descriptions (visual facts only). Edit anytime from admin.
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Product } from '../modules/products/product.model.js';

const copy: Record<string, string> = {
  'collar-sweatshirt': 'A quarter-snap collar sweatshirt in light black, with cream raglan sleeves and three clean stripes. Easy to wear, hard to dress down.',
  'zipper-sweatshirt': 'A quarter-zip sweatshirt in a ribbed, soft-touch knit. Sits sharp under a jacket and holds its own without one.',
  'checked-shirt': 'Bold checks, two flap pockets, a relaxed fit. Wears like a shirt and layers like a jacket.',
};
await mongoose.connect(env.MONGODB_URI);
for (const [slug, description] of Object.entries(copy)) await Product.updateOne({ slug, description: '' }, { $set: { description } });
console.log('done');
await mongoose.disconnect();

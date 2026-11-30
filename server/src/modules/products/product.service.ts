import mongoose from 'mongoose';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { Settings } from '../settings/settings.model.js';
import { AppError } from '../../core/errors/AppError.js';
import { slugify } from '../../core/utils/slug.js';
import { processImage } from '../uploads/image.service.js';
import { storage } from '../uploads/storage.js';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listPublic(q: any) {
  const f: any = { isActive: true, deletedAt: null };
  if (q.category) {
    const c = await Category.findOne({ slug: q.category, isActive: true });
    if (!c) return { items: [], total: 0 };
    f.category = c._id;
  }
  if (q.q) f.$or = [{ name: new RegExp(esc(q.q), 'i') }, { tags: new RegExp(esc(q.q), 'i') }];
  if (q.minPrice != null || q.maxPrice != null) f.basePrice = { ...(q.minPrice != null && { $gte: q.minPrice }), ...(q.maxPrice != null && { $lte: q.maxPrice }) };
  if (q.featured) f.isFeatured = q.featured === 'true';
  if (q.isNewArrival) f.isNewArrival = q.isNewArrival === 'true';
  const vf: any = {};
  if (q.color) vf.colorName = new RegExp(`^${esc(q.color)}$`, 'i');
  if (q.size) vf.sizes = { $elemMatch: { size: q.size, stock: { $gt: 0 } } };
  if (Object.keys(vf).length) f.variants = { $elemMatch: vf };
  const sort: any = { 'price-asc': { basePrice: 1 }, 'price-desc': { basePrice: -1 }, newest: { createdAt: -1 }, featured: { isFeatured: -1, sortOrder: 1 } }[q.sort as string];
  const [items, total] = await Promise.all([
    Product.find(f).sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).populate('category', 'name slug').lean(),
    Product.countDocuments(f),
  ]);
  return { items, total };
}

export async function getBySlug(slug: string) {
  const p = await Product.findOne({ slug, isActive: true, deletedAt: null }).populate('category', 'name slug').lean();
  if (!p) throw AppError.notFound('Product not found');
  const related = await Product.find({ _id: { $ne: p._id }, isActive: true, deletedAt: null }).sort({ isFeatured: -1 }).limit(4).lean();
  return { ...p, related };
}

// ---- admin ----
export async function listAdmin(q: any) {
  const f: any = q.includeInactive === 'true' ? { deletedAt: null } : { deletedAt: null, isActive: true };
  if (q.q) f.name = new RegExp(esc(q.q), 'i');
  if (q.category) f.category = q.category;
  const [items, total] = await Promise.all([
    Product.find(f).sort({ sortOrder: 1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate('category', 'name slug').lean(),
    Product.countDocuments(f),
  ]);
  return { items, total };
}
async function uniqueSlug(name: string, exceptId?: string) {
  const base = slugify(name) || 'product';
  let slug = base, n = 2;
  while (await Product.exists({ slug, ...(exceptId && { _id: { $ne: exceptId } }) })) slug = `${base}-${n++}`;
  return slug;
}
async function ensureCategory(id: string) {
  if (!mongoose.isValidObjectId(id) || !(await Category.exists({ _id: id }))) throw AppError.badRequest('Category not found');
}
export async function getAdmin(id: string) {
  const p = await Product.findOne({ _id: id, deletedAt: null }).populate('category', 'name slug').lean();
  if (!p) throw AppError.notFound('Product not found');
  return p;
}
export async function create(input: any) {
  await ensureCategory(input.category);
  return Product.create({ ...input, slug: await uniqueSlug(input.name), variants: [] });
}
export async function update(id: string, patch: any) {
  const set: any = { ...patch };
  if (patch.category) await ensureCategory(patch.category);
  if (patch.name) set.slug = await uniqueSlug(patch.name, id);
  const p = await Product.findOneAndUpdate({ _id: id, deletedAt: null }, { $set: set }, { returnDocument: 'after' });
  if (!p) throw AppError.notFound('Product not found');
  return p;
}
export async function softDelete(id: string) {
  const p = await Product.findOneAndUpdate({ _id: id, deletedAt: null }, { $set: { deletedAt: new Date(), isActive: false } });
  if (!p) throw AppError.notFound('Product not found');
}
export async function duplicate(id: string) {
  const p = await Product.findOne({ _id: id, deletedAt: null }).lean();
  if (!p) throw AppError.notFound('Product not found');
  const { _id, createdAt, updatedAt, __v, ...rest } = p as any;
  const name = `${p.name} (Copy)`;
  return Product.create({ ...rest, name, slug: await uniqueSlug(name), isActive: false, isFeatured: false });
}

async function loadProduct(id: string) {
  const p = await Product.findOne({ _id: id, deletedAt: null });
  if (!p) throw AppError.notFound('Product not found');
  return p;
}
async function checkSizes(sizes: { size: string }[]) {
  const s = await Settings.findOne({ key: 'main' }).lean();
  const allowed = new Set(s?.sizes ?? ['M', 'L', 'XL']);
  const bad = sizes.find((x) => !allowed.has(x.size));
  if (bad) throw AppError.badRequest(`Size "${bad.size}" is not enabled in settings`);
}
export async function addVariant(id: string, input: any) {
  const p = await loadProduct(id);
  await checkSizes(input.sizes);
  if (p.variants.some((v) => v.colorName.toLowerCase() === input.colorName.toLowerCase())) throw AppError.conflict('That color already exists');
  p.variants.push({ ...input, images: [] });
  await p.save();
  return p;
}
export async function updateVariant(id: string, vid: string, patch: any) {
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  if (!v) throw AppError.notFound('Variant not found');
  if (patch.sizes) await checkSizes(patch.sizes);
  Object.assign(v, patch);
  await p.save();
  return p;
}
export async function removeVariant(id: string, vid: string) {
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  if (!v) throw AppError.notFound('Variant not found');
  v.deleteOne();
  await p.save();
  return p;
}
export async function addImages(id: string, vid: string, type: 'main' | 'live', files: Express.Multer.File[]) {
  if (!files.length) throw AppError.badRequest('No images uploaded');
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  if (!v) throw AppError.notFound('Variant not found');
  for (const f of files) {
    const n = v.images.length;
    const key = `products/${p.slug}/${slugify(v.colorName)}-u${Date.now()}-${n}`;
    const out = await processImage(f.buffer, key);
    const liveCount = v.images.filter((i) => i.type === 'live').length;
    v.images.push({ ...out, type, order: type === 'live' ? liveCount + 1 : 0, alt: `${p.name} in ${v.colorName}${type === 'live' ? ', worn' : ''}` } as any);
  }
  normalizeImages(v);
  await p.save();
  return p;
}
/** Keep exactly: main first (if any), then lives numbered 1..n in current array order. */
function normalizeImages(v: any) {
  const imgs = [...v.images];
  const mainIdx = imgs.findIndex((i) => i.type === 'main');
  const sorted = [...(mainIdx >= 0 ? [imgs[mainIdx]] : []), ...imgs.filter((_, i) => i !== mainIdx)];
  let n = 0;
  sorted.forEach((i) => { i.order = i.type === 'main' ? 0 : ++n; });
  v.images = sorted;
}
export async function reorderImages(id: string, vid: string, order: number[]) {
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  if (!v) throw AppError.notFound('Variant not found');
  const len = v.images.length;
  if (order.length !== len || new Set(order).size !== len || order.some((i) => i >= len)) throw AppError.badRequest('Invalid order');
  const old = [...v.images];
  v.images = order.map((i) => old[i]!) as any;
  normalizeImages(v);
  await p.save();
  return p;
}
export async function updateImage(id: string, vid: string, idx: number, meta: any) {
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  const img = v?.images[idx];
  if (!v || !img) throw AppError.notFound('Image not found');
  if (meta.alt !== undefined) img.alt = meta.alt;
  if (meta.type === 'main') v.images.forEach((i, k) => { i.type = k === idx ? 'main' : i.type === 'main' ? 'live' : i.type; });
  else if (meta.type === 'live') img.type = 'live';
  normalizeImages(v);
  await p.save();
  return p;
}
export async function removeImage(id: string, vid: string, idx: number) {
  const p = await loadProduct(id);
  const v = p.variants.id(vid);
  const img = v?.images[idx];
  if (!v || !img) throw AppError.notFound('Image not found');
  const urls = img.files.flatMap((f) => [f.webp, f.avif]).filter(Boolean) as string[];
  v.images.splice(idx, 1);
  normalizeImages(v);
  await p.save();
  await Promise.all(urls.map((u) => storage.remove(u)));
  return p;
}

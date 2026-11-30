import { Category } from './category.model.js';
import { Product } from '../products/product.model.js';
import { AppError } from '../../core/errors/AppError.js';
import { slugify } from '../../core/utils/slug.js';

export const listPublic = () => Category.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
export const listAll = () => Category.find().sort({ sortOrder: 1 }).lean();
export async function create(input: any) {
  const slug = slugify(input.name);
  if (await Category.exists({ slug })) throw AppError.conflict('A category with this name exists');
  const sortOrder = input.sortOrder ?? (await Category.countDocuments());
  return Category.create({ ...input, slug, sortOrder });
}
export async function update(id: string, patch: any) {
  const set: any = { ...patch };
  if (patch.name) {
    set.slug = slugify(patch.name);
    if (await Category.exists({ slug: set.slug, _id: { $ne: id } })) throw AppError.conflict('A category with this name exists');
  }
  const c = await Category.findByIdAndUpdate(id, { $set: set }, { returnDocument: 'after' });
  if (!c) throw AppError.notFound('Category not found');
  return c;
}
export async function remove(id: string) {
  if (await Product.exists({ category: id, deletedAt: null })) throw AppError.conflict('Category still has products. Move or delete them first.');
  const c = await Category.findByIdAndDelete(id);
  if (!c) throw AppError.notFound('Category not found');
}
export async function reorder(ids: string[]) {
  await Category.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: i } } } })));
  return listAll();
}

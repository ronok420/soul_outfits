import { Schema, model } from 'mongoose';

const imageFile = new Schema({ width: Number, webp: String, avif: String }, { _id: false });
const imageSchema = new Schema(
  {
    files: [imageFile], // one entry per width, ascending
    alt: String,
    type: { type: String, enum: ['main', 'live'], required: true },
    order: { type: Number, default: 0 },
    blurDataURL: String,
    width: Number,
    height: Number,
  },
  { _id: false },
);
const variantSchema = new Schema({
  colorName: { type: String, required: true },
  colorHex: { type: String, required: true },
  images: [imageSchema],
  sizes: [{ _id: false, size: { type: String, required: true }, stock: { type: Number, default: 0, min: 0 } }],
});

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: { type: String, default: '' },
    fabric: { type: String, default: '' },
    fit: { type: String, default: '' },
    careInstructions: { type: String, default: '' },
    basePrice: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    tags: [String],
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
    sortOrder: { type: Number, default: 0 },
    variants: [variantSchema],
  },
  { timestamps: true },
);
export const Product = model('Product', productSchema);

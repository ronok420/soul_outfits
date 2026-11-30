import { Schema, model } from 'mongoose';

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const itemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String, slug: String, color: String, size: String,
    unitPrice: Number, quantity: Number, lineTotal: Number, image: String,
  },
  { _id: false },
);
const orderSchema = new Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    items: [itemSchema],
    customer: {
      name: String, phone: { type: String, index: true }, altPhone: String,
      address: String, area: String, district: String, note: String,
    },
    deliveryZone: { type: String, enum: ['insideDhaka', 'outsideDhaka'] },
    deliveryCharge: Number, subtotal: Number, total: Number,
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    statusHistory: [{ _id: false, status: String, at: { type: Date, default: Date.now }, by: String, note: String }],
    adminNotes: { type: String, default: '' },
    source: { type: String, enum: ['web', 'whatsapp'], default: 'web' },
    ip: String,
    flags: { duplicateCount: { type: Number, default: 0 } },
    seenByAdmin: { type: Boolean, default: false },
  },
  { timestamps: true },
);
orderSchema.index({ createdAt: -1 });
export const Order = model('Order', orderSchema);

const counterSchema = new Schema({ _id: String, seq: Number });
export const Counter = model('Counter', counterSchema);

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDb } from '../src/config/db.js';
import { Product } from '../src/modules/products/product.model.js';
import { Category } from '../src/modules/categories/category.model.js';
import { Order } from '../src/modules/orders/order.model.js';
import { Settings } from '../src/modules/settings/settings.model.js';

const app = createApp();
let pid = '';
const customer = { name: 'Test Buyer', phone: '+8801712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1, Road 2, Mirpur' };
const order = (over: any = {}, qty = 2) => ({ items: [{ productId: pid, color: 'Black', size: 'M', quantity: qty }], customer, ...over });
const stock = async () => (await Product.findById(pid).lean())!.variants[0]!.sizes.find((s) => s.size === 'M')!.stock;

beforeAll(async () => {
  await connectDb();
  await Promise.all([Product.deleteMany({}), Category.deleteMany({}), Order.deleteMany({}), Settings.deleteMany({})]);
  const c = await Category.create({ name: 'Zipper Sweatshirt', slug: 'zipper-sweatshirt' });
  const p = await Product.create({ name: 'Zipper Sweatshirt', slug: 'zipper-sweatshirt', category: c._id, basePrice: 890,
    variants: [{ colorName: 'Black', colorHex: '#111111', images: [], sizes: [{ size: 'M', stock: 3 }, { size: 'L', stock: 0 }] }] });
  pid = String(p._id);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('POST /orders', () => {
  it('recalculates price server-side and decrements stock', async () => {
    const r = await request(app).post('/api/v1/orders').send(order());
    expect(r.status).toBe(201);
    expect(r.body.data.subtotal).toBe(1780);
    expect(r.body.data.deliveryCharge).toBe(70);
    expect(r.body.data.total).toBe(1850);
    expect(r.body.data.orderNumber).toMatch(/^SO-\d+$/);
    expect(await stock()).toBe(1);
  });
  it('price tampering fails (unknown price fields rejected)', async () => {
    const body: any = order(); body.items[0].unitPrice = 1; body.total = 1;
    const r = await request(app).post('/api/v1/orders').send(body);
    expect(r.status).toBe(400);
  });
  it('ignores nothing: stored price always equals DB price', async () => {
    const o = await Order.findOne().lean();
    expect(o!.items[0]!.unitPrice).toBe(890);
  });
  it('out of stock fails and leaves stock untouched', async () => {
    const r = await request(app).post('/api/v1/orders').send(order({}, 5));
    expect(r.status).toBe(409);
    expect(await stock()).toBe(1);
  });
  it('zero-stock size fails', async () => {
    const body = order(); body.items[0]!.size = 'L';
    expect((await request(app).post('/api/v1/orders').send(body)).status).toBe(409);
  });
  it('multi-line rollback when one line fails', async () => {
    const body = order(); body.items.push({ productId: pid, color: 'Black', size: 'L', quantity: 1 });
    expect((await request(app).post('/api/v1/orders').send(body)).status).toBe(409);
    expect(await stock()).toBe(1);
  });
  it('rejects bad phone', async () => {
    expect((await request(app).post('/api/v1/orders').send(order({ customer: { ...customer, phone: '12345' } }))).status).toBe(400);
  });
  it('outside Dhaka charge', async () => {
    const r = await request(app).post('/api/v1/orders').send(order({ customer: { ...customer, district: 'Sylhet' } }, 1));
    expect(r.body.data.deliveryCharge).toBe(130);
  });
  it('rejects NoSQL operator injection', async () => {
    const r = await request(app).post('/api/v1/orders').send(order({ customer: { ...customer, phone: { $ne: '' } } }));
    expect(r.status).toBe(400);
  });
});

describe('tracking + admin guard', () => {
  it('needs both order number and matching phone', async () => {
    const o = await Order.findOne().lean();
    expect((await request(app).get('/api/v1/orders/track').query({ orderNumber: o!.orderNumber })).status).toBe(400);
    expect((await request(app).get('/api/v1/orders/track').query({ orderNumber: o!.orderNumber, phone: '01800000000' })).status).toBe(404);
    expect((await request(app).get('/api/v1/orders/track').query({ orderNumber: o!.orderNumber, phone: '01712345678' })).status).toBe(200);
  });
  it('admin routes require auth', async () => {
    expect((await request(app).get('/api/v1/admin/orders')).status).toBe(401);
    expect((await request(app).get('/api/v1/admin/products')).status).toBe(401);
  });
});

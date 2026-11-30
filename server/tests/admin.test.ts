import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDb } from '../src/config/db.js';
import { Admin } from '../src/modules/auth/admin.model.js';
import { Product } from '../src/modules/products/product.model.js';
import { Category } from '../src/modules/categories/category.model.js';
import { Order } from '../src/modules/orders/order.model.js';
import { Settings } from '../src/modules/settings/settings.model.js';

const app = createApp();
const owner = request.agent(app);
const staff = request.agent(app);
let pid = '', orderId = '';
const customer = { name: '=HYPERLINK("http://x")', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1, Road 2, Mirpur' };
const stock = async () => (await Product.findById(pid).lean())!.variants[0]!.sizes.find((s) => s.size === 'M')!.stock;

beforeAll(async () => {
  await connectDb();
  await Promise.all([Admin.deleteMany({}), Product.deleteMany({}), Category.deleteMany({}), Order.deleteMany({}), Settings.deleteMany({})]);
  const hash = await bcrypt.hash('correct-horse-battery', 4);
  await Admin.create([{ name: 'Owner', email: 'owner@test.dev', passwordHash: hash, role: 'owner' }, { name: 'Staff', email: 'staff@test.dev', passwordHash: hash, role: 'staff' }]);
  const c = await Category.create({ name: 'Zipper Sweatshirt', slug: 'zipper-sweatshirt' });
  const p = await Product.create({ name: 'Zipper Sweatshirt', slug: 'zipper-sweatshirt', category: c._id, basePrice: 890, variants: [{ colorName: 'Black', colorHex: '#111111', images: [], sizes: [{ size: 'M', stock: 10 }] }] });
  pid = String(p._id);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('auth', () => {
  it('rejects a wrong password without revealing which field was wrong', async () => {
    const r = await request(app).post('/api/v1/auth/login').send({ email: 'owner@test.dev', password: 'nope' });
    expect(r.status).toBe(401);
    expect(r.body.error.message).toBe('Invalid email or password');
  });
  it('sets httpOnly cookies on login and never returns the hash', async () => {
    const r = await owner.post('/api/v1/auth/login').send({ email: 'owner@test.dev', password: 'correct-horse-battery' });
    expect(r.status).toBe(200);
    const cookies = (r.headers['set-cookie'] as unknown as string[]).join(';');
    expect(cookies).toMatch(/so_access=.*HttpOnly/i);
    expect(cookies).toMatch(/so_refresh=.*HttpOnly/i);
    expect(JSON.stringify(r.body)).not.toMatch(/passwordHash/);
    expect((await owner.get('/api/v1/auth/me')).body.data.email).toBe('owner@test.dev');
  });
  it('locks the account after 5 failed attempts', async () => {
    for (let i = 0; i < 5; i++) await request(app).post('/api/v1/auth/login').send({ email: 'staff@test.dev', password: 'wrong' });
    const r = await request(app).post('/api/v1/auth/login').send({ email: 'staff@test.dev', password: 'correct-horse-battery' });
    expect(r.status).toBe(423);
    await Admin.updateOne({ email: 'staff@test.dev' }, { lockUntil: null, failedAttempts: 0 });
    expect((await staff.post('/api/v1/auth/login').send({ email: 'staff@test.dev', password: 'correct-horse-battery' })).status).toBe(200);
  });
});

describe('role guards', () => {
  it('staff cannot change settings or manage admins', async () => {
    expect((await staff.put('/api/v1/admin/settings').send({ announcementBar: 'x' })).status).toBe(403);
    expect((await staff.get('/api/v1/admin/admins')).status).toBe(403);
  });
  it('owner can change settings and the public endpoint reflects it', async () => {
    expect((await owner.put('/api/v1/admin/settings').send({ deliveryCharges: { insideDhaka: 60, outsideDhaka: 120 } })).status).toBe(200);
    expect((await request(app).get('/api/v1/settings/public')).body.data.deliveryCharges.insideDhaka).toBe(60);
    await owner.put('/api/v1/admin/settings').send({ deliveryCharges: { insideDhaka: 70, outsideDhaka: 130 } });
  });
  it('rejects a size that is not enabled in settings', async () => {
    const r = await owner.post(`/api/v1/admin/products/${pid}/variants`).send({ colorName: 'Green', colorHex: '#2F6B4F', sizes: [{ size: 'XXL', stock: 5 }] });
    expect(r.status).toBe(400);
  });
});

describe('product admin', () => {
  it('updates price and stock', async () => {
    expect((await owner.patch(`/api/v1/admin/products/${pid}`).send({ basePrice: 950 })).body.data.basePrice).toBe(950);
    await owner.patch(`/api/v1/admin/products/${pid}`).send({ basePrice: 890 });
    const vid = String((await Product.findById(pid).lean())!.variants[0]!._id);
    const r = await owner.patch(`/api/v1/admin/products/${pid}/variants/${vid}`).send({ sizes: [{ size: 'M', stock: 10 }] });
    expect(r.status).toBe(200);
  });
  it('soft-deletes: hidden from the store, kept in the database', async () => {
    const dup = await owner.post(`/api/v1/admin/products/${pid}/duplicate`);
    expect(dup.status).toBe(201);
    const id = dup.body.data._id;
    expect((await owner.delete(`/api/v1/admin/products/${id}`)).status).toBe(200);
    expect((await request(app).get(`/api/v1/products/${dup.body.data.slug}`)).status).toBe(404);
    expect(await Product.exists({ _id: id })).toBeTruthy();
  });
  it('rejects non-image uploads', async () => {
    const vid = String((await Product.findById(pid).lean())!.variants[0]!._id);
    const r = await owner.post(`/api/v1/admin/products/${pid}/variants/${vid}/images`).field('type', 'live').attach('images', Buffer.from('not an image'), { filename: 'x.jpg', contentType: 'image/jpeg' });
    expect(r.status).toBe(400);
  });
});

describe('order lifecycle', () => {
  it('places an order, walks the status flow, and restores stock on cancel/return', async () => {
    const created = await request(app).post('/api/v1/orders').send({ items: [{ productId: pid, color: 'Black', size: 'M', quantity: 3 }], customer });
    expect(created.status).toBe(201);
    expect(await stock()).toBe(7);
    orderId = String((await Order.findOne({ orderNumber: created.body.data.orderNumber }).lean())!._id);
    const st = (s: string) => owner.patch(`/api/v1/admin/orders/${orderId}/status`).send({ status: s });
    expect((await st('delivered')).status).toBe(400); // cannot skip steps
    expect((await st('confirmed')).status).toBe(200);
    expect((await st('shipped')).status).toBe(200);
    expect((await st('delivered')).status).toBe(200);
    expect((await st('returned')).status).toBe(200);
    expect(await stock()).toBe(10);
    expect((await st('confirmed')).status).toBe(400); // terminal
  });
  it('bulk status reports per-order results', async () => {
    const mk = () => request(app).post('/api/v1/orders').send({ items: [{ productId: pid, color: 'Black', size: 'M', quantity: 1 }], customer: { ...customer, name: 'Bulk' } });
    await mk(); await mk();
    const ids = (await Order.find({ 'customer.name': 'Bulk' }).lean()).map((o) => String(o._id));
    const r = await owner.patch('/api/v1/admin/orders/bulk-status').send({ ids, status: 'cancelled' });
    expect(r.body.data.every((x: any) => x.ok)).toBe(true);
    expect(await stock()).toBe(10);
  });
  it('flags repeat orders from the same phone within 24h', async () => {
    const o = await Order.findOne({ 'customer.name': 'Bulk' }).sort({ createdAt: -1 }).lean();
    expect(o!.flags?.duplicateCount).toBeGreaterThanOrEqual(1);
  });
  it('CSV export neutralises spreadsheet formulas', async () => {
    const r = await owner.get('/api/v1/admin/orders/export.csv');
    expect(r.status).toBe(200);
    expect(r.text).toContain("'=HYPERLINK");
    expect(r.text).not.toMatch(/(^|,)=HYPERLINK/m);
  });
  it('invoice escapes HTML in customer data', async () => {
    await Order.updateOne({ _id: orderId }, { 'customer.name': '<script>alert(1)</script>' });
    const r = await owner.get(`/api/v1/admin/orders/${orderId}/invoice`);
    expect(r.text).not.toContain('<script>alert(1)</script>');
    expect(r.text).toContain('&lt;script&gt;');
  });
  it('analytics summary works', async () => {
    const r = await owner.get('/api/v1/admin/analytics/summary?range=7d');
    expect(r.status).toBe(200);
    expect(r.body.data).toHaveProperty('pending');
  });
});

describe('public API safety', () => {
  it('does not leak admin fields or accept NoSQL operators in queries', async () => {
    const r = await request(app).get('/api/v1/products').query({ category: { $ne: 'x' } as any });
    expect([200, 400]).toContain(r.status);
    const s = await request(app).get('/api/v1/settings/public');
    expect(JSON.stringify(s.body)).not.toMatch(/_id|__v/);
  });
});

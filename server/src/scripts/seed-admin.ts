import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Admin } from '../modules/auth/admin.model.js';

const email = process.argv[2]?.toLowerCase();
if (!email) { console.error('usage: tsx src/scripts/seed-admin.ts <email> [name]'); process.exit(1); }
const name = process.argv[3] ?? 'Owner';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const password = Array.from(crypto.randomBytes(16), (b) => alphabet[b % alphabet.length]).join('');

await mongoose.connect(env.MONGODB_URI);
const passwordHash = await bcrypt.hash(password, 12);
await Admin.findOneAndUpdate({ email }, { $set: { name, passwordHash, role: 'owner', failedAttempts: 0, lockUntil: null }, $inc: { tokenVersion: 1 } }, { upsert: true });
console.log(`Owner admin ready\n  email:    ${email}\n  password: ${password}\n(shown once - change it after first login)`);
await mongoose.disconnect();

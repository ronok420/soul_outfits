import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env.js';

/** Swap this implementation for Cloudinary/S3 later; callers only use the interface. */
export interface StorageProvider {
  save(key: string, data: Buffer): Promise<string>; // returns public URL path
  removePrefix(keyPrefix: string): Promise<void>;
  remove(url: string): Promise<void>;
}
const root = () => path.resolve(env.UPLOAD_DIR);

export const localStorage: StorageProvider = {
  async save(key, data) {
    const file = path.join(root(), key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
    return '/uploads/' + key.split(path.sep).join('/');
  },
  async removePrefix(prefix) {
    const dir = path.join(root(), prefix);
    if (!dir.startsWith(root())) return;
    await fs.rm(dir, { recursive: true, force: true });
  },
  async remove(url) {
    const file = path.join(root(), url.replace(/^\/uploads\//, ''));
    if (!file.startsWith(root())) return;
    await fs.rm(file, { force: true });
  },
};

/** Cloudinary (raw delivery: bytes are served exactly as we processed them). Uses CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET, or the single CLOUDINARY_URL. */
if (env.STORAGE_PROVIDER === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
}
const cloudinaryStorage: StorageProvider = {
  save(key, data) {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({ public_id: key, resource_type: 'raw', overwrite: true, invalidate: true }, (err, res) => (err || !res ? reject(err ?? new Error('Upload failed')) : resolve(res.secure_url))).end(data);
    });
  },
  async removePrefix(prefix) { await cloudinary.api.delete_resources_by_prefix(prefix, { resource_type: 'raw' }); },
  async remove(url) {
    const m = url.match(/\/raw\/upload\/(?:v\d+\/)?(.+)$/);
    if (m) await cloudinary.uploader.destroy(decodeURIComponent(m[1]!), { resource_type: 'raw' });
  },
};
export const storage: StorageProvider = env.STORAGE_PROVIDER === 'cloudinary' ? cloudinaryStorage : localStorage;

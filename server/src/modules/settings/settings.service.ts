import { Settings } from './settings.model.js';

export async function getSettings() {
  const doc = await Settings.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
  return doc!;
}
export const getPublicSettings = async () => {
  const { _id, __v, key, createdAt, updatedAt, ...rest } = (await getSettings()).toObject() as any;
  return rest;
};
export async function updateSettings(patch: Record<string, unknown>) {
  await getSettings();
  return Settings.findOneAndUpdate({ key: 'main' }, { $set: patch }, { returnDocument: 'after' });
}

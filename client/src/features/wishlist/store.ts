import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WState { slugs: string[]; toggle: (slug: string) => void; has: (slug: string) => boolean }
export const useWishlist = create<WState>()(persist((set, get) => ({
  slugs: [],
  toggle: (slug) => set((s) => ({ slugs: s.slugs.includes(slug) ? s.slugs.filter((x) => x !== slug) : [slug, ...s.slugs] })),
  has: (slug) => get().slugs.includes(slug),
}), { name: 'so-wishlist' }));

interface RState { slugs: string[]; push: (slug: string) => void }
export const useRecentlyViewed = create<RState>()(persist((set) => ({
  slugs: [], push: (slug) => set((s) => ({ slugs: [slug, ...s.slugs.filter((x) => x !== slug)].slice(0, 10) })),
}), { name: 'so-recent' }));

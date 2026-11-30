import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  key: string; productId: string; slug: string; name: string; color: string; colorHex: string; size: string;
  unitPrice: number; // snapshot for display only; server recalculates at order time
  quantity: number; image?: string;
}
export const lineKey = (productId: string, color: string, size: string) => `${productId}|${color}|${size}`;
export const MAX_QTY = 10;

interface CartState {
  items: CartItem[]; open: boolean; bump: number;
  add: (i: Omit<CartItem, 'key'>) => void;
  setQty: (key: string, q: number) => void;
  remove: (key: string) => CartItem | undefined;
  restore: (item: CartItem, index?: number) => void;
  change: (key: string, patch: { color?: string; colorHex?: string; size?: string; image?: string }) => void;
  clear: () => void;
  setOpen: (o: boolean) => void;
}
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [], open: false, bump: 0,
      add: (i) => set((s) => {
        const key = lineKey(i.productId, i.color, i.size);
        const ex = s.items.find((x) => x.key === key);
        const items = ex ? s.items.map((x) => (x.key === key ? { ...x, quantity: Math.min(MAX_QTY, x.quantity + i.quantity) } : x)) : [...s.items, { ...i, key, quantity: Math.min(MAX_QTY, i.quantity) }];
        return { items, bump: s.bump + 1, open: true };
      }),
      setQty: (key, q) => set((s) => ({ items: q <= 0 ? s.items.filter((x) => x.key !== key) : s.items.map((x) => (x.key === key ? { ...x, quantity: Math.min(MAX_QTY, q) } : x)) })),
      remove: (key) => { const it = get().items.find((x) => x.key === key); set((s) => ({ items: s.items.filter((x) => x.key !== key) })); return it; },
      restore: (item, index) => set((s) => { const items = [...s.items]; items.splice(index ?? items.length, 0, item); return { items }; }),
      change: (key, patch) => set((s) => {
        const cur = s.items.find((x) => x.key === key); if (!cur) return s;
        const next = { ...cur, ...patch }; next.key = lineKey(cur.productId, next.color, next.size);
        const merged = s.items.find((x) => x.key === next.key && x.key !== key);
        const items = s.items.filter((x) => x.key !== key && x.key !== next.key);
        const at = s.items.findIndex((x) => x.key === key);
        items.splice(Math.min(at, items.length), 0, merged ? { ...next, quantity: Math.min(MAX_QTY, merged.quantity + next.quantity) } : next);
        return { items };
      }),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'so-cart', partialize: (s) => ({ items: s.items }) },
  ),
);
export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);

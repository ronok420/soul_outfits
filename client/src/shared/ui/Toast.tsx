import { create } from 'zustand';
import { AnimatePresence, motion } from 'motion/react';

interface ToastItem { id: number; message: string; action?: { label: string; onClick: () => void }; tone?: 'default' | 'error' }
interface ToastState { items: ToastItem[]; push: (t: Omit<ToastItem, 'id'>, ms?: number) => void; dismiss: (id: number) => void }
let n = 0;
export const useToast = create<ToastState>((set, get) => ({
  items: [],
  push: (t, ms = 4500) => { const id = ++n; set((s) => ({ items: [...s.items, { ...t, id }].slice(-3) })); setTimeout(() => get().dismiss(id), ms); },
  dismiss: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));
export const toast = (message: string, opts: Partial<Omit<ToastItem, 'id' | 'message'>> = {}) => useToast.getState().push({ message, ...opts });

export function Toaster() {
  const { items, dismiss } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className={`pointer-events-auto flex min-h-12 items-center gap-4 rounded-sm px-4 py-2 text-sm shadow-xl ${t.tone === 'error' ? 'bg-oxblood text-bone' : 'bg-ink text-bone'}`} role="status">
            <span>{t.message}</span>
            {t.action && <button className="label-caps text-brass underline-offset-4 hover:underline" onClick={() => { t.action!.onClick(); dismiss(t.id); }}>{t.action.label}</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

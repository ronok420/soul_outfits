import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { create } from 'zustand';
import { Portal } from '@/shared/ui/Portal';
import { useFocusTrap } from '@/shared/hooks/useFocusTrap';
import { Pic } from '@/shared/ui/Pic';
import { formatPrice } from '@/shared/lib/formatPrice';
import { mainImage, useSearch } from '@/features/catalog/api';

export const useSearchUi = create<{ open: boolean; setOpen: (o: boolean) => void }>((set) => ({ open: false, setOpen: (open) => set({ open }) }));

function Inner({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { const t = setTimeout(() => setQ(text), 250); return () => clearTimeout(t); }, [text]);
  useFocusTrap(ref, true, onClose);
  const { data, isFetching } = useSearch(q);
  return (
    <Portal>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label="Search" tabIndex={-1} className="fixed inset-0 z-[85] overflow-y-auto bg-bg text-fg" data-lenis-prevent
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        <div className="mx-auto max-w-3xl px-4 pt-6 lg:pt-16">
          <div className="flex items-center gap-3 border-b border-fg/30 pb-3">
            <Search size={22} aria-hidden />
            <input data-autofocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search sweatshirts, shirts, colours…" aria-label="Search products" className="font-display min-w-0 flex-1 bg-transparent text-2xl outline-none placeholder:text-muted/70 lg:text-4xl" />
            <button onClick={onClose} aria-label="Close search" className="tap grid place-items-center rounded-full hover:bg-fg/8"><X size={22} /></button>
          </div>
          <div className="py-6" aria-live="polite">
            {q.trim().length < 2 ? <p className="text-muted">Type at least two letters.</p>
              : isFetching && !data ? <p className="text-muted">Searching…</p>
              : data?.length ? (
                <ul className="divide-y divide-line">{data.map((p) => (
                  <li key={p._id}><Link to={`/product/${p.slug}`} onClick={onClose} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 py-3 hover:bg-fg/5">
                    <Pic image={mainImage(p.variants[0])} ratio="4/5" sizes="64px" className="rounded-xs" />
                    <span><span className="block font-semibold">{p.name}</span><span className="text-sm text-muted">{p.variants.map((v) => v.colorName).join(', ')}</span></span>
                    <span className="font-semibold tabular-nums">{formatPrice(p.basePrice)}</span></Link></li>))}</ul>
              ) : <p className="text-muted">Nothing for “{q}”. Try “zipper” or “checked”.</p>}
          </div>
        </div>
      </motion.div>
    </Portal>
  );
}
export function SearchOverlay() {
  const { open, setOpen } = useSearchUi();
  return <AnimatePresence>{open && <Inner onClose={() => setOpen(false)} />}</AnimatePresence>;
}

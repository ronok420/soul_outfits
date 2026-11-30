import { useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { Portal } from './Portal';
import { cn } from '../lib/cn';

interface Props { open: boolean; onClose: () => void; title: string; side?: 'right' | 'bottom'; children: ReactNode; footer?: ReactNode; className?: string }
/** Drawer: slides from right (cart) or bottom (mobile filters), spring physics. */
export function Sheet(p: Props) {
  return <AnimatePresence>{p.open && <SheetInner {...p} />}</AnimatePresence>;
}
function SheetInner({ onClose, title, side = 'right', children, footer, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const tid = useId();
  useFocusTrap(ref, true, onClose);
  const from = side === 'right' ? { x: '100%' } : { y: '100%' };
  return (
    <Portal>
      <div className="fixed inset-0 z-[70]">
        <motion.div className="absolute inset-0 bg-ink/55" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.aside
          ref={ref} role="dialog" aria-modal="true" aria-labelledby={tid} tabIndex={-1}
          initial={from} animate={{ x: 0, y: 0 }} exit={from} transition={{ type: 'spring', stiffness: 380, damping: 38, mass: 0.9 }}
          drag={side === 'bottom' ? 'y' : false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={(_, i) => side === 'bottom' && (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
          className={cn('absolute flex flex-col bg-surface text-fg outline-none', side === 'right' ? 'inset-y-0 right-0 w-full max-w-md' : 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-md', className)}
        >
          {side === 'bottom' && <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-fg/25" />}
          <header className="hairline-b flex items-center justify-between px-5 py-4">
            <h2 id={tid} className="label-caps">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="tap -mr-2 grid place-items-center rounded-full hover:bg-fg/8"><X size={20} /></button>
          </header>
          <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {footer && <footer className="hairline-t pb-safe px-5 py-4">{footer}</footer>}
        </motion.aside>
      </div>
    </Portal>
  );
}

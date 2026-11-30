import { useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { Portal } from './Portal';

interface Props { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }
export function Dialog({ open, onClose, title, children, wide }: Props) {
  return (
    <AnimatePresence>{open && <DialogInner onClose={onClose} title={title} wide={wide}>{children}</DialogInner>}</AnimatePresence>
  );
}
function DialogInner({ onClose, title, children, wide }: Omit<Props, 'open'>) {
  const ref = useRef<HTMLDivElement>(null);
  const tid = useId();
  useFocusTrap(ref, true, onClose);
  return (
    <Portal>
      <div className="fixed inset-0 z-[80] grid place-items-center p-4">
        <motion.div className="absolute inset-0 bg-ink/60" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.div
          ref={ref} role="dialog" aria-modal="true" aria-labelledby={tid} tabIndex={-1}
          data-lenis-prevent className={`relative max-h-[88dvh] w-full overflow-y-auto rounded-sm bg-surface p-6 text-fg shadow-2xl outline-none sm:p-8 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
          initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-5 flex items-start justify-between gap-6">
            <h2 id={tid} className="display-md">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="tap -mr-2 -mt-2 grid place-items-center rounded-full hover:bg-fg/8"><X size={20} /></button>
          </div>
          {children}
        </motion.div>
      </div>
    </Portal>
  );
}

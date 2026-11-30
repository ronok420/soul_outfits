import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export const PageHeader = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="font-display text-3xl tracking-tight">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);
export const Card = ({ children, className, title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) => (
  <section className={cn('rounded-sm border border-line bg-surface', className)}>
    {title && <header className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 className="label-caps">{title}</h2>{action}</header>}
    <div className="p-5">{children}</div>
  </section>
);

const tone: Record<string, string> = {
  pending: 'bg-[#F6E7C8] text-[#6B4A0E]', confirmed: 'bg-[#DCE8F5] text-[#1F3F66]', shipped: 'bg-[#E6E0F3] text-[#3D2C6B]',
  delivered: 'bg-[#D9EBDD] text-[#1E5B2F]', cancelled: 'bg-[#EEDCDC] text-[#6B1E1E]', returned: 'bg-[#E8E5E0] text-[#4A453D]',
};
export const StatusBadge = ({ status }: { status: string }) => <span className={cn('inline-block rounded-xs px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-wider', tone[status] ?? tone.returned)}>{status}</span>;

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2 text-sm">
      <span className="text-muted">Page {page} of {pages}</span>
      <button aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} className="tap grid place-items-center rounded-xs border border-line disabled:opacity-40"><ChevronLeft size={16} /></button>
      <button aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} className="tap grid place-items-center rounded-xs border border-line disabled:opacity-40"><ChevronRight size={16} /></button>
    </nav>
  );
}
export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-ink' : 'bg-ink/25')}>
      <span className={cn('absolute top-0.5 size-5 rounded-full bg-bone transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>{label}
  </label>
);
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => <th className={cn('label-caps whitespace-nowrap px-4 py-3 text-left font-semibold text-muted', className)}>{children}</th>;
export const Td = ({ children, className, ...p }: React.TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn('px-4 py-3 align-middle', className)} {...p}>{children}</td>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-14 text-center text-muted">{children}</p>;
export const fmtDate = (d: string | Date) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

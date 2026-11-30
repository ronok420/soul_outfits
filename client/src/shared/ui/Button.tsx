import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

type Variant = 'primary' | 'brass' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; size?: Size; loading?: boolean; full?: boolean }

const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-fg/85',
  brass: 'bg-brass text-ink hover:bg-[#c9a468]',
  outline: 'border border-fg/30 text-fg hover:border-fg hover:bg-fg/5',
  ghost: 'text-fg hover:bg-fg/8',
  danger: 'bg-oxblood text-bone hover:bg-[#802626]',
};
const sizes: Record<Size, string> = { sm: 'h-9 px-4 text-xs', md: 'h-11 px-6 text-[0.8125rem]', lg: 'h-14 px-8 text-sm' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, full, className, children, disabled, type = 'button', ...rest }, ref) {
  return (
    <button
      ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={cn('tap inline-flex select-none items-center justify-center gap-2 rounded-xs font-semibold uppercase tracking-[0.14em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45', variants[variant], sizes[size], full && 'w-full', className)}
      {...rest}
    >
      {loading && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
});

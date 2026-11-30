import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

interface FieldWrap { label: string; error?: string; hint?: string; className?: string }
const control = 'tap w-full rounded-xs border border-fg/25 bg-surface px-3.5 text-[0.9375rem] text-fg placeholder:text-muted/80 transition-colors focus:border-fg focus:outline-none focus-visible:outline-none aria-[invalid=true]:border-danger';

function Wrap({ id, label, error, hint, className, children }: FieldWrap & { id: string; children: ReactNode }) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <label htmlFor={id} className="label-caps text-muted">{label}</label>
      {children}
      {error ? <p id={`${id}-e`} role="alert" className="text-[0.8125rem] text-danger">{error}</p> : hint ? <p id={`${id}-h`} className="text-[0.8125rem] text-muted">{hint}</p> : null}
    </div>
  );
}
type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldWrap;
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, className, ...rest }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} className={className}>
      <input ref={ref} id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className={cn(control, 'h-12')} {...rest} />
    </Wrap>
  );
});
type TAProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrap;
export const Textarea = forwardRef<HTMLTextAreaElement, TAProps>(function Textarea({ label, error, hint, className, ...rest }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} className={className}>
      <textarea ref={ref} id={id} rows={3} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={cn(control, 'py-3')} {...rest} />
    </Wrap>
  );
});
type SelProps = SelectHTMLAttributes<HTMLSelectElement> & FieldWrap;
export const Select = forwardRef<HTMLSelectElement, SelProps>(function Select({ label, error, hint, className, children, ...rest }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint} className={className}>
      <select ref={ref} id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={cn(control, 'h-12')} {...rest}>{children}</select>
    </Wrap>
  );
});

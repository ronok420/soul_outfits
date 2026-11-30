import { cn } from '../lib/cn';

interface Props { hex: string; name: string; selected?: boolean; onClick?: () => void; size?: 'sm' | 'md' }
/** Real color swatch. 44px hit area, visible ring when selected, name for screen readers. */
export function Swatch({ hex, name, selected, onClick, size = 'md' }: Props) {
  const d = size === 'sm' ? 'size-5' : 'size-7';
  return (
    <button type="button" onClick={onClick} aria-label={name} aria-pressed={selected} title={name} className="tap grid place-items-center rounded-full">
      <span className={cn('block rounded-full border border-fg/25 outline-offset-2 transition-all', d, selected && 'outline-2 outline-fg')} style={{ background: hex }} />
    </button>
  );
}

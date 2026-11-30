import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { cn } from '../lib/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const toggle = useTheme((s) => s.toggle);
  return (
    <button onClick={toggle} aria-label="Toggle light and dark theme" className={cn('tap grid place-items-center rounded-full hover:bg-fg/8', className)}>
      <Sun size={19} className="hidden dark:block" /><Moon size={19} className="dark:hidden" />
    </button>
  );
}

import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

type Tone = 'neutral' | 'brass' | 'sale' | 'dark' | 'success';
const tones: Record<Tone, string> = {
  neutral: 'border border-fg/25 text-fg',
  brass: 'bg-brass text-ink',
  sale: 'bg-oxblood text-bone',
  dark: 'bg-fg text-bg',
  success: 'border border-fg/25 text-fg before:mr-1.5 before:inline-block before:size-1.5 before:rounded-full before:bg-brass',
};
export function Badge({ tone = 'neutral', className, ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn('label-caps inline-flex items-center rounded-xs px-2 py-1 text-[0.625rem] leading-none', tones[tone], className)} {...p} />;
}

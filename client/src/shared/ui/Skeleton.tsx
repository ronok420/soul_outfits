import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';
export const Skeleton = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div aria-hidden className={cn('skeleton rounded-xs', className)} {...p} />;

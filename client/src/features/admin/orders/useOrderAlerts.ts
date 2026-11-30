import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/lib/apiClient';
import { toast } from '@/shared/ui';

/** Polls every 30s. Beeps + toasts when the unseen pending count rises. */
export function useOrderAlerts() {
  const prev = useRef<number | null>(null);
  const q = useQuery({ queryKey: ['admin', 'badge'], refetchInterval: 30_000, queryFn: async () => (await api.get<{ unseen: number; pending: number }>('/admin/orders/badge')).data });
  useEffect(() => {
    const n = q.data?.unseen;
    if (n === undefined) return;
    if (prev.current !== null && n > prev.current) {
      toast(`${n - prev.current} new order${n - prev.current > 1 ? 's' : ''} received`);
      try {
        const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.6);
      } catch { /* audio blocked until user interacts */ }
    }
    prev.current = n;
  }, [q.data?.unseen]);
  return q.data;
}

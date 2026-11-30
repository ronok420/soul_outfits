import { useEffect, type ReactNode } from 'react';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/apiClient';
import { MotionConfig } from 'motion/react';
import Lenis from 'lenis';
import { Toaster } from '@/shared/ui';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { applyTheme, useTheme, watchSystemTheme } from '@/shared/hooks/useTheme';

const queryClient: QueryClient = new QueryClient({
  // An admin request that comes back 401 (session cookie missing or expired) sends the user back to the sign-in page
  // instead of silently showing empty screens.
  queryCache: new QueryCache({ onError: (e, q) => { if (e instanceof ApiError && e.status === 401 && q.queryKey[0] === 'admin' && q.queryKey[1] !== 'me') queryClient.setQueryData(['admin', 'me'], null); } }),
  defaultOptions: { queries: { retry: (n, e) => !(e instanceof ApiError && e.status === 401) && n < 1, refetchOnWindowFocus: false, staleTime: 60_000 } } });

function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
}

export function Providers({ children }: { children: ReactNode }) {
  useSmoothScroll();
  useEffect(() => { applyTheme(useTheme.getState().theme); return watchSystemTheme(); }, []);
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          {children}
          <Toaster />
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

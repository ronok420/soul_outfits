import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/shared/lib/apiClient';
import { toast } from '@/shared/ui';

export interface Me { id: string; name: string; email: string; role: 'owner' | 'staff' }
export const useMe = () => useQuery({
  queryKey: ['admin', 'me'], retry: false, staleTime: 5 * 60_000,
  queryFn: async () => {
    try { return (await api.get<Me>('/auth/me')).data; }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) { try { return (await api.post<Me>('/auth/refresh')).data; } catch { return null; } }
      throw e;
    }
  },
});
export const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Try again.');
export const notifyError = (e: unknown) => toast(errMsg(e), { tone: 'error' });

/** Download a CSV through the authenticated API (cookie) as a file. */
export async function downloadCsv(path: string, filename: string) {
  const base = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';
  const res = await fetch(base + path, { credentials: 'include' });
  if (!res.ok) throw new Error('Export failed');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click(); URL.revokeObjectURL(url);
}
export const apiBase = () => import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

export interface AdminSettings {
  deliveryCharges: { insideDhaka: number; outsideDhaka: number }; freeDeliveryThreshold: number | null; sizes: string[];
  heroSlides: { image: string; headline: string; subline?: string; link?: string }[]; announcementBar: string;
  storePhone: string; whatsappNumber: string; facebookUrl: string; messengerUrl: string; address: string;
  sizeChart: { size: string; chest?: string; length?: string; shoulder?: string; sleeve?: string }[];
  fitFinderRules: { maxHeightCm: number; maxWeightKg: number; size: string }[];
}
export const useAdminSettings = () => useQuery({ queryKey: ['admin', 'settings'], queryFn: async () => (await api.get<AdminSettings>('/admin/settings')).data });

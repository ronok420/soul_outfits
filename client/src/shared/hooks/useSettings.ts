import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export interface PublicSettings {
  deliveryCharges: { insideDhaka: number; outsideDhaka: number };
  freeDeliveryThreshold: number | null;
  sizes: string[];
  announcementBar: string;
  storePhone: string; whatsappNumber: string; facebookUrl: string; messengerUrl: string; address: string;
  heroSlides: { image: string; headline: string; subline?: string; link?: string }[];
  sizeChart: { size: string; chest?: string; length?: string; shoulder?: string; sleeve?: string }[];
  fitFinderRules: { maxHeightCm: number; maxWeightKg: number; size: string }[];
}
export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<PublicSettings>('/settings/public')).data, staleTime: 5 * 60_000 });

import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/lib/apiClient';
import type { Category, Product } from './types';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get<Category[]>('/categories')).data, staleTime: 10 * 60_000 });

export interface ProductFilters { category?: string; color?: string; size?: string; sort?: string; q?: string; minPrice?: string; maxPrice?: string; featured?: string; isNewArrival?: string }
const qs = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== undefined && v !== '' && p.set(k, String(v)));
  return p.toString();
};

export function useProductList(f: ProductFilters, limit = 12) {
  return useInfiniteQuery({
    queryKey: ['products', f, limit],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const r = await api.get<Product[]>('/products?' + qs({ ...f, page: pageParam, limit }));
      return { items: r.data, page: r.meta!.page as number, pages: r.meta!.pages as number, total: r.meta!.total as number };
    },
    getNextPageParam: (l) => (l.page < l.pages ? l.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}
/** All active products in one call, used by home, cart pricing and search suggestions. */
export const useAllProducts = () =>
  useQuery({ queryKey: ['products-all'], queryFn: async () => (await api.get<Product[]>('/products?limit=60')).data, staleTime: 2 * 60_000 });

export function useProduct(slug?: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ['product', slug], enabled: !!slug,
    queryFn: async () => (await api.get<Product>(`/products/${slug}`)).data,
    // show the already-loaded catalogue entry instantly (no skeleton), then refresh in the background
    initialData: () => qc.getQueryData<Product[]>(['products-all'])?.find((p) => p.slug === slug) ?? qc.getQueriesData<{ pages: { items: Product[] }[] }>({ queryKey: ['products'] }).flatMap(([, d]) => d?.pages.flatMap((x) => x.items) ?? []).find((p) => p.slug === slug),
    initialDataUpdatedAt: 0,
  });
}

export function useSearch(q: string) {
  return useQuery({ queryKey: ['search', q], enabled: q.trim().length >= 2, queryFn: async () => (await api.get<Product[]>('/products?' + qs({ q, limit: 8 }))).data, placeholderData: keepPreviousData });
}
export const categoryOf = (p: Product) => (typeof p.category === 'string' ? null : p.category);
export const priceRange = (p: Product) => p.basePrice;
export const totalStock = (p: Product) => p.variants.reduce((n, v) => n + v.sizes.reduce((m, s) => m + s.stock, 0), 0);
export const mainImage = (v: Product['variants'][number] | undefined) => v?.images.find((i) => i.type === 'main') ?? v?.images[0];
export const liveImages = (v: Product['variants'][number] | undefined) => (v?.images ?? []).filter((i) => i.type === 'live').sort((a, b) => a.order - b.order);

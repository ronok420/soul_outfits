import { useMemo } from 'react';
import { useAllProducts } from '@/features/catalog/api';
import type { Product } from '@/features/catalog/types';
import { useSettings } from '@/shared/hooks/useSettings';
import { type CartItem, useCart } from './store';

export interface CartLineData { item: CartItem; product?: Product; unitPrice: number; stock: number; unavailable: boolean }

/** Joins cart items with live catalogue data so prices and stock shown are current. The server still recalculates at order time. */
export function useCartLines() {
  const items = useCart((s) => s.items);
  const { data: products, isLoading } = useAllProducts();
  const { data: settings } = useSettings();
  return useMemo(() => {
    const lines: CartLineData[] = items.map((item) => {
      const product = products?.find((p) => p._id === item.productId);
      const stock = product?.variants.find((v) => v.colorName === item.color)?.sizes.find((s) => s.size === item.size)?.stock;
      return { item, product, unitPrice: product?.basePrice ?? item.unitPrice, stock: stock ?? (isLoading ? 99 : 0), unavailable: !isLoading && (!product || (stock ?? 0) < 1) };
    });
    const subtotal = lines.reduce((n, l) => n + (l.unavailable ? 0 : l.unitPrice * l.item.quantity), 0);
    const threshold = settings?.freeDeliveryThreshold ?? null;
    return { lines, subtotal, threshold, remaining: threshold ? Math.max(0, threshold - subtotal) : 0, settings, isLoading, hasUnavailable: lines.some((l) => l.unavailable) };
  }, [items, products, settings, isLoading]);
}

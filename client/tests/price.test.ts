import { describe, expect, it } from 'vitest';
import { computeTotals, formatPrice, lineTotal } from '@/shared/lib/formatPrice';

describe('price utils', () => {
  it('formats taka with grouping and no decimals', () => {
    expect(formatPrice(890)).toBe('৳890');
    expect(formatPrice(1890)).toBe('৳1,890');
    expect(formatPrice(1234567)).toBe('৳1,234,567');
    expect(formatPrice(649.6)).toBe('৳650');
  });
  it('line total = unit x qty', () => expect(lineTotal(890, 3)).toBe(2670));
  it('subtotal sums lines, total adds delivery', () => {
    const t = computeTotals([{ unitPrice: 890, quantity: 2 }, { unitPrice: 650, quantity: 1 }], 70);
    expect(t).toEqual({ subtotal: 2430, deliveryCharge: 70, total: 2500 });
  });
  it('empty cart has zero subtotal', () => expect(computeTotals([], 0).total).toBe(0));
});

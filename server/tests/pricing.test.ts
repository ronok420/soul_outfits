import { describe, it, expect } from 'vitest';
import { computeTotals, lineTotal } from '../src/core/utils/pricing.js';
import { zoneForDistrict } from '../src/core/utils/districts.js';

const s = { deliveryCharges: { insideDhaka: 70, outsideDhaka: 130 } };
describe('pricing', () => {
  it('line total = unit x qty', () => expect(lineTotal(890, 3)).toBe(2670));
  it('subtotal + delivery inside Dhaka', () => {
    expect(computeTotals([{ unitPrice: 890, quantity: 2 }, { unitPrice: 650, quantity: 1 }], 'insideDhaka', s)).toEqual({ subtotal: 2430, deliveryCharge: 70, total: 2500 });
  });
  it('outside Dhaka charge', () => expect(computeTotals([{ unitPrice: 650, quantity: 1 }], 'outsideDhaka', s).total).toBe(780));
  it('free delivery at threshold', () => {
    expect(computeTotals([{ unitPrice: 1000, quantity: 3 }], 'outsideDhaka', { ...s, freeDeliveryThreshold: 3000 }).deliveryCharge).toBe(0);
    expect(computeTotals([{ unitPrice: 1000, quantity: 2 }], 'outsideDhaka', { ...s, freeDeliveryThreshold: 3000 }).deliveryCharge).toBe(130);
  });
  it('zone from district', () => { expect(zoneForDistrict('Dhaka')).toBe('insideDhaka'); expect(zoneForDistrict('Sylhet')).toBe('outsideDhaka'); });
});

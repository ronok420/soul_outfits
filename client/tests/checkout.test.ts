import { describe, expect, it } from 'vitest';
import { checkoutSchema, normalizePhone } from '@/features/checkout/schema';
import { recommendSize } from '@/features/product/FitFinder';

const ok = { name: 'Rafi Ahmed', phone: '01712345678', district: 'Dhaka', area: 'Mirpur', address: 'House 1, Road 2, Mirpur' };
describe('checkout validation', () => {
  it('normalises +880 and spaces', () => { expect(normalizePhone('+880 1712-345678')).toBe('01712345678'); expect(normalizePhone('8801712345678')).toBe('01712345678'); });
  it('accepts a valid order', () => expect(checkoutSchema.safeParse(ok).success).toBe(true));
  it('rejects bad phones', () => {
    for (const p of ['12345', '01212345678', '0171234567', 'abc']) expect(checkoutSchema.safeParse({ ...ok, phone: p }).success).toBe(false);
  });
  it('accepts +880 phone and stores it normalised', () => {
    const r = checkoutSchema.parse({ ...ok, phone: '+8801712345678' });
    expect(r.phone).toBe('01712345678');
  });
  it('rejects unknown district and short address', () => {
    expect(checkoutSchema.safeParse({ ...ok, district: 'Atlantis' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...ok, address: 'short' }).success).toBe(false);
  });
});
describe('fit finder', () => {
  const rules = [{ maxHeightCm: 168, maxWeightKg: 65, size: 'M' }, { maxHeightCm: 175, maxWeightKg: 78, size: 'L' }, { maxHeightCm: 300, maxWeightKg: 400, size: 'XL' }];
  const sizes = ['M', 'L', 'XL'];
  it('small build -> M', () => expect(recommendSize(165, 60, rules, sizes)).toBe('M'));
  it('mid build -> L', () => expect(recommendSize(172, 72, rules, sizes)).toBe('L'));
  it('between sizes goes up: short but heavy -> larger', () => expect(recommendSize(165, 76, rules, sizes)).toBe('L'));
  it('tall and heavy -> XL', () => expect(recommendSize(185, 95, rules, sizes)).toBe('XL'));
});

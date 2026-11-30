import { beforeEach, describe, expect, it } from 'vitest';
import { cartCount, lineKey, MAX_QTY, useCart } from '@/features/cart/store';

const item = { productId: 'p1', slug: 'zipper', name: 'Zipper', color: 'Black', colorHex: '#111111', size: 'M', unitPrice: 890, quantity: 1 };
beforeEach(() => useCart.setState({ items: [], open: false, bump: 0 }));

describe('cart store', () => {
  it('adds a line and opens the drawer', () => {
    useCart.getState().add(item);
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().open).toBe(true);
  });
  it('merges the same product/colour/size and caps quantity', () => {
    const { add } = useCart.getState();
    add(item); add({ ...item, quantity: 20 });
    const [l] = useCart.getState().items;
    expect(useCart.getState().items).toHaveLength(1);
    expect(l!.quantity).toBe(MAX_QTY);
  });
  it('keeps different sizes as separate lines', () => {
    const { add } = useCart.getState();
    add(item); add({ ...item, size: 'L' });
    expect(useCart.getState().items).toHaveLength(2);
    expect(cartCount(useCart.getState().items)).toBe(2);
  });
  it('setQty to 0 removes the line', () => {
    useCart.getState().add(item);
    useCart.getState().setQty(lineKey('p1', 'Black', 'M'), 0);
    expect(useCart.getState().items).toHaveLength(0);
  });
  it('remove returns the item so it can be restored (undo)', () => {
    const s = useCart.getState();
    s.add(item); s.add({ ...item, size: 'L' });
    const gone = s.remove(lineKey('p1', 'Black', 'M'));
    expect(gone?.size).toBe('M');
    useCart.getState().restore(gone!, 0);
    expect(useCart.getState().items[0]!.size).toBe('M');
  });
  it('changing size to an existing line merges quantities', () => {
    const s = useCart.getState();
    s.add({ ...item, quantity: 2 }); s.add({ ...item, size: 'L', quantity: 3 });
    s.change(lineKey('p1', 'Black', 'M'), { size: 'L' });
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().items[0]!.quantity).toBe(5);
  });
});

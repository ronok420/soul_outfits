let p: Promise<unknown> | undefined;
/** Warm the product page chunk so card -> product navigation is instant (needed for the shared-image transition). */
export const preloadProduct = () => (p ??= import('./ProductPage'));

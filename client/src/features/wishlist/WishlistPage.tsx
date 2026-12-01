import { Link } from 'react-router-dom';
import { Button, ErrorState } from '@/shared/ui';
import { useSeo } from '@/shared/hooks/useSeo';
import { useAllProducts } from '@/features/catalog/api';
import { ProductCard, ProductCardSkeleton } from '@/features/catalog/components/ProductCard';
import { useWishlist } from './store';

export default function WishlistPage() {
  useSeo({ title: 'Wishlist' });
  const slugs = useWishlist((s) => s.slugs);
  const { data, isLoading, isError, refetch } = useAllProducts();
  const items = slugs.map((s) => data?.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-12 lg:px-10 lg:py-20">
      <p className="label-caps text-muted">Saved</p><h1 className="display-lg mt-3">Wishlist</h1>
      {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading && slugs.length ? (
        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">{slugs.map((s) => <ProductCardSkeleton key={s} />)}</div>
      ) : items.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{items.map((p) => <ProductCard key={p._id} product={p} level={2} />)}</div>
      ) : (
        <div className="grid place-items-center gap-4 py-24 text-center"><p className="display-md">Nothing saved yet.</p><p className="text-muted">Tap the heart on anything you like. It stays on this device.</p><Link to="/shop"><Button variant="outline">Browse the collection</Button></Link></div>
      )}
    </div>
  );
}

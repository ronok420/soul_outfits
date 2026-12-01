import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { Heart, Home, MessageCircle, Search, ShoppingBag, Store, PackageSearch } from 'lucide-react';
import { Logo } from '@/shared/ui/Logo';
import { ThemeToggle } from '@/shared/ui/ThemeToggle';
import { useSettings } from '@/shared/hooks/useSettings';
import { cn } from '@/shared/lib/cn';
import { cartCount, useCart } from '@/features/cart/store';
import { CartDrawer } from '@/features/cart/CartDrawer';
import { SearchOverlay, useSearchUi } from '@/features/search/SearchOverlay';
import { motion } from 'motion/react';
import { CustomCursor } from '@/shared/ui/motion';

function AnnouncementBar() {
  const { data } = useSettings();
  const text = data?.announcementBar || 'Cash on Delivery all over Bangladesh';
  const items = Array.from({ length: 8 }, (_, i) => <span key={i} className="mx-8 inline-flex items-center gap-8 whitespace-nowrap">{text}<span aria-hidden className="size-1 rounded-full bg-brass" /></span>);
  return (
    <aside className="marquee overflow-hidden bg-ink py-2 text-bone" aria-label="Announcement">
      <p className="sr-only">{text}</p>
      <div className="label-caps marquee-track text-[0.6875rem]" aria-hidden>
        <div className="flex">{items}</div>
        <div className="flex">{items}</div>
      </div>
    </aside>
  );
}

const nav = [{ to: '/shop', label: 'Shop' }, { to: '/shop?category=collar-sweatshirt', label: 'Collar' }, { to: '/shop?category=zipper-sweatshirt', label: 'Zipper' }, { to: '/shop?category=checked-shirt', label: 'Checked' }];

function CartButton() {
  const items = useCart((s) => s.items);
  const bump = useCart((s) => s.bump);
  const n = cartCount(items);
  return (
    <button onClick={() => useCart.getState().setOpen(true)} aria-label={`Cart, ${n} ${n === 1 ? 'item' : 'items'}`} className="tap relative grid place-items-center rounded-full hover:bg-fg/8">
      <ShoppingBag size={19} />
      {n > 0 && <motion.span key={bump} initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} className="absolute right-0.5 top-1 grid min-w-4 place-items-center rounded-full bg-brass px-1 text-[0.625rem] font-bold leading-4 text-ink">{n}</motion.span>}
    </button>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 text-bone backdrop-blur-xl [--accent:var(--color-brass)] [--fg:var(--color-bone)] [--line:rgb(243_239_232/0.12)]">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-6 px-4 lg:px-10">
        <Link to="/" aria-label="Soul Outfits home"><Logo height={46} /></Link>
        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {nav.map((n) => <NavLink key={n.to} to={n.to} className="label-caps py-2 text-fg/80 transition-colors hover:text-fg">{n.label}</NavLink>)}
          <NavLink to="/track" className="label-caps py-2 text-fg/80 hover:text-fg">Track order</NavLink>
        </nav>
        <div className="flex items-center">
          <button onClick={() => useSearchUi.getState().setOpen(true)} aria-label="Search" className="tap grid place-items-center rounded-full hover:bg-fg/8"><Search size={19} /></button>
          <Link to="/wishlist" aria-label="Wishlist" className="tap hidden place-items-center rounded-full hover:bg-fg/8 lg:grid"><Heart size={19} /></Link>
          <ThemeToggle />
          <CartButton />
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { data } = useSettings();
  return (
    <footer className="stage mt-32">
      <div className="mx-auto grid max-w-[1500px] gap-14 px-4 py-20 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-10">
        <div>
          <Logo height={104} />
          <p className="font-display mt-8 max-w-sm text-2xl italic leading-snug text-bone/85">Made for the man who doesn't need to shout.</p>
        </div>
        {[
          { h: 'Shop', l: [['Collar Sweatshirt', '/shop?category=collar-sweatshirt'], ['Zipper Sweatshirt', '/shop?category=zipper-sweatshirt'], ['Checked Shirt', '/shop?category=checked-shirt']] },
          { h: 'Help', l: [['Track order', '/track'], ['Size guide', '/shop'], ['Cash on delivery', '/shop']] },
        ].map((c) => (
          <div key={c.h}>
            <p className="label-caps text-stone">{c.h}</p>
            <ul className="mt-5 grid gap-3">{c.l.map(([t, to]) => <li key={t}><Link className="text-bone/85 hover:text-brass" to={to!}>{t}</Link></li>)}</ul>
          </div>
        ))}
        <div>
          <p className="label-caps text-stone">Talk to us</p>
          <ul className="mt-5 grid gap-3 text-bone/85">
            {data?.storePhone && <li>{data.storePhone}</li>}
            {data?.address && <li>{data.address}</li>}
            {data?.facebookUrl && <li><a className="hover:text-brass" href={data.facebookUrl} target="_blank" rel="noreferrer">Facebook</a></li>}
            <li>Cash on delivery, nationwide</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1500px] justify-between border-t border-bone/12 px-4 py-6 text-xs text-stone lg:px-10">
        <span>© {new Date().getFullYear()} Soul Outfits</span><span>Dhaka, Bangladesh</span>
      </div>
    </footer>
  );
}

function BottomNav() {
  const items = [{ to: '/', icon: Home, label: 'Home', end: true }, { to: '/shop', icon: Store, label: 'Shop' }, { to: '/wishlist', icon: Heart, label: 'Wishlist' }, { to: '/cart', icon: ShoppingBag, label: 'Cart' }, { to: '/track', icon: PackageSearch, label: 'Track' }];
  return (
    <nav aria-label="Mobile" className="pb-safe-0 fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-bg/95 backdrop-blur-sm lg:hidden">
      {items.map(({ to, icon: I, label, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('tap relative flex flex-col items-center justify-center gap-1 py-2 text-[0.625rem] font-semibold uppercase tracking-[0.12em]', isActive ? 'text-fg' : 'text-muted')}>
          <I size={20} strokeWidth={1.75} />{label}
        </NavLink>
      ))}
    </nav>
  );
}

function ContactFab() {
  const { data } = useSettings();
  const wa = data?.whatsappNumber?.replace(/\D/g, '');
  if (!wa && !data?.messengerUrl) return null;
  return (
    <a href={wa ? `https://wa.me/${wa.startsWith('0') ? '88' + wa : wa}` : data!.messengerUrl} target="_blank" rel="noreferrer" aria-label="Chat with us"
      className="fixed bottom-20 right-4 z-40 grid size-12 place-items-center rounded-full bg-brass text-ink shadow-lg transition-transform hover:scale-105 lg:bottom-6 lg:right-6">
      <MessageCircle size={22} />
    </a>
  );
}

export function StoreLayout() {
  return (
    <div className="grain flex min-h-dvh flex-col bg-bg pb-16 lg:pb-0">
      <a href="#main" className="sr-only z-[100] bg-fg px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Skip to content</a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
      <BottomNav />
      <CartDrawer />
      <SearchOverlay />
      <ContactFab />
      <CustomCursor />
      <ScrollRestoration />
    </div>
  );
}

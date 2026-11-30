import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, KeyRound, LogOut, Menu, Package, Settings, ShoppingBag, Tags, Users, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/lib/apiClient';
import { useMe } from '@/features/admin/api';
import { useOrderAlerts } from '@/features/admin/orders/useOrderAlerts';
import { Logo } from '@/shared/ui/Logo';
import { cn } from '@/shared/lib/cn';

const links = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

/** Calm, neutral shell: dark sidebar, light content. Becomes a slide-over on mobile. */
export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const alerts = useOrderAlerts();
  const qc = useQueryClient();
  const logout = async () => { await api.post('/auth/logout').catch(() => null); qc.clear(); location.assign('/admin/login'); };
  const side = (
    <nav aria-label="Admin" className="flex h-full flex-col gap-1 p-4">
      <div className="mb-6 px-2 pt-2"><Logo height={52} /></div>
      {links.map(({ to, label, icon: I, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
          className={({ isActive }) => cn('tap flex items-center gap-3 rounded-sm px-3 text-sm text-bone/70 transition-colors hover:bg-bone/8 hover:text-bone', isActive && 'bg-bone/10 text-bone')}>
          <I size={18} />{label}
          {to === '/admin/orders' && (alerts?.pending ?? 0) > 0 && <span aria-label={`${alerts!.pending} pending`} className={cn('ml-auto rounded-full px-2 py-0.5 text-[0.6875rem] font-bold', (alerts?.unseen ?? 0) > 0 ? 'bg-brass text-ink' : 'bg-bone/15 text-bone')}>{alerts!.pending}</span>}
        </NavLink>
      ))}
      <div className="mt-auto grid gap-1 border-t border-bone/10 pt-3">
        <NavLink to="/admin/account" onClick={() => setOpen(false)} className="tap flex items-center gap-3 rounded-sm px-3 text-sm text-bone/70 hover:bg-bone/8 hover:text-bone"><KeyRound size={18} />Account & team</NavLink>
        <button onClick={logout} className="tap flex items-center gap-3 rounded-sm px-3 text-left text-sm text-bone/70 hover:bg-bone/8 hover:text-bone"><LogOut size={18} />Sign out</button>
        <p className="px-3 pt-1 text-xs text-stone">{me?.name} · {me?.role}</p>
      </div>
    </nav>
  );
  return (
    <div className="force-light min-h-dvh bg-[#F4F3F0] text-ink lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-dvh bg-[#141414] lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#141414]">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="tap absolute right-2 top-2 grid place-items-center text-bone"><X size={20} /></button>
            {side}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/10 bg-[#F4F3F0]/95 px-4 backdrop-blur-sm lg:px-8">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="tap -ml-2 grid place-items-center lg:hidden"><Menu size={22} /></button>
          <span className="label-caps text-ink/60">Admin</span>
          <span aria-hidden className="w-11" />
        </header>
        <main className="p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

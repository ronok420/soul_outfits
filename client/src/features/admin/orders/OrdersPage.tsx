import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Download, Search } from 'lucide-react';
import { api } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { cn } from '@/shared/lib/cn';
import { Button, Skeleton, toast } from '@/shared/ui';
import { downloadCsv, notifyError } from '../api';
import { Empty, PageHeader, Pagination, StatusBadge, Td, Th, fmtDate } from '../ui';

const TABS = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'] as const;
const NEXT: Record<string, string[]> = { pending: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered', 'returned'], delivered: ['returned'] };

export default function OrdersPage() {
  const [sp, setSp] = useSearchParams();
  const qc = useQueryClient();
  const status = sp.get('status') ?? 'all', page = Number(sp.get('page') ?? 1), from = sp.get('from') ?? '', to = sp.get('to') ?? '';
  const [q, setQ] = useState(sp.get('q') ?? '');
  const [sel, setSel] = useState<string[]>([]);
  const set = (k: string, v: string) => setSp((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n; }, { replace: true });
  useEffect(() => { const t = setTimeout(() => (sp.get('q') ?? '') !== q && set('q', q.trim()), 350); return () => clearTimeout(t); }, [q]); // eslint-disable-line
  const params = new URLSearchParams({ page: String(page), limit: '20', ...(status !== 'all' && { status }), ...(from && { from }), ...(to && { to }), ...(sp.get('q') && { q: sp.get('q')! }) });
  const { data, isLoading, isFetching } = useQuery({ queryKey: ['admin', 'orders', params.toString()], placeholderData: (p) => p, queryFn: () => api.get<any[]>(`/admin/orders?${params}`) });
  useEffect(() => setSel([]), [params.toString()]); // eslint-disable-line
  const orders = data?.data ?? [], meta = data?.meta, counts: Record<string, number> = meta?.counts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const bulk = useMutation({
    mutationFn: (status: string) => api.patch<{ id: string; ok: boolean; error?: string }[]>('/admin/orders/bulk-status', { ids: sel, status }),
    onSuccess: ({ data }) => { const bad = data.filter((r) => !r.ok); toast(bad.length ? `${data.length - bad.length} updated, ${bad.length} skipped (${bad[0]!.error})` : `${data.length} orders updated`, bad.length ? { tone: 'error' } : {}); setSel([]); qc.invalidateQueries({ queryKey: ['admin'] }); },
    onError: notifyError,
  });
  const allOn = orders.length > 0 && sel.length === orders.length;
  const exportQs = new URLSearchParams({ ...(status !== 'all' && { status }), ...(from && { from }), ...(to && { to }), ...(sp.get('q') && { q: sp.get('q')! }) }).toString();
  const bulkTargets = sel.length ? [...new Set(orders.filter((o) => sel.includes(o._id)).flatMap((o) => NEXT[o.status] ?? []))] : [];

  return (
    <>
      <PageHeader title="Orders" sub={`${total} total`}>
        <Button variant="outline" size="sm" onClick={() => downloadCsv(`/admin/orders/export.csv?${exportQs}`, 'orders.csv').catch(notifyError)}><Download size={14} />Export CSV</Button>
      </PageHeader>

      <div className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Order status">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={status === t} onClick={() => set('status', t === 'all' ? '' : t)}
            className={cn('label-caps tap shrink-0 rounded-xs border px-3.5', status === t ? 'border-ink bg-ink text-bone' : 'border-line bg-surface text-muted hover:text-ink')}>
            {t} <span className="ml-1 opacity-70">{t === 'all' ? total : counts[t] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative"><span className="sr-only">Search orders</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order number, phone or name" className="tap w-full rounded-xs border border-line bg-surface pl-9 pr-3 text-sm" /></label>
        <label className="flex items-center gap-2 text-sm"><span className="label-caps text-muted">From</span><input type="date" value={from} onChange={(e) => set('from', e.target.value)} className="tap rounded-xs border border-line bg-surface px-2" /></label>
        <label className="flex items-center gap-2 text-sm"><span className="label-caps text-muted">To</span><input type="date" value={to} onChange={(e) => set('to', e.target.value)} className="tap rounded-xs border border-line bg-surface px-2" /></label>
      </div>

      {sel.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-sm bg-ink px-4 py-3 text-bone" role="region" aria-label="Bulk actions">
          <span className="text-sm">{sel.length} selected</span>
          {bulkTargets.map((s) => <Button key={s} size="sm" variant={s === 'cancelled' ? 'danger' : 'brass'} loading={bulk.isPending} onClick={() => bulk.mutate(s)}>Mark {s}</Button>)}
          {!bulkTargets.length && <span className="text-sm text-bone/70">No common next step</span>}
        </div>
      )}

      <div className={cn('overflow-x-auto rounded-sm border border-line bg-surface', isFetching && 'opacity-80')}>
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line"><tr><Th className="w-10"><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSel(allOn ? [] : orders.map((o) => o._id))} /></Th><Th>Order</Th><Th>Customer</Th><Th>District</Th><Th>Status</Th><Th className="text-right">Total</Th><Th>Placed</Th></tr></thead>
          <tbody>
            {isLoading && Array.from({ length: 6 }, (_, i) => <tr key={i}><td colSpan={7} className="p-3"><Skeleton className="h-8 w-full" /></td></tr>)}
            {orders.map((o) => (
              <tr key={o._id} className="border-t border-line hover:bg-ink/[.03]">
                <Td><input type="checkbox" aria-label={`Select ${o.orderNumber}`} checked={sel.includes(o._id)} onChange={() => setSel((s) => (s.includes(o._id) ? s.filter((x) => x !== o._id) : [...s, o._id]))} /></Td>
                <Td><Link to={`/admin/orders/${o._id}`} className="font-semibold underline-offset-4 hover:underline">{o.orderNumber}</Link>
                  {o.status === 'pending' && !o.seenByAdmin && <span className="ml-2 rounded-full bg-brass px-1.5 py-0.5 text-[0.625rem] font-bold text-ink">NEW</span>}
                  {o.flags?.duplicateCount > 0 && <span title={`${o.flags.duplicateCount} other order(s) from this phone in the 24h before`} className="ml-2 inline-flex items-center gap-1 text-oxblood"><AlertTriangle size={14} /><span className="sr-only">Possible duplicate</span></span>}</Td>
                <Td>{o.customer?.name}<br /><span className="text-muted">{o.customer?.phone}</span></Td>
                <Td>{o.customer?.district}</Td><Td><StatusBadge status={o.status} /></Td>
                <Td className="text-right tabular-nums">{formatPrice(o.total)}</Td><Td className="whitespace-nowrap text-muted">{fmtDate(o.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
        {!isLoading && !orders.length && <Empty>No orders match.</Empty>}
      </div>
      <Pagination page={page} pages={meta?.pages ?? 1} onPage={(p) => set('page', String(p))} />
    </>
  );
}

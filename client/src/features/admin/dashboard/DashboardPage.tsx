import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { api } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { cn } from '@/shared/lib/cn';
import { ErrorState, Skeleton } from '@/shared/ui';
import { Card, Empty, PageHeader, StatusBadge, fmtDate } from '../ui';

interface Summary { range: string; revenue: number; orders: number; aov: number; pending: number; byStatus: Record<string, number>; daily: { date: string; revenue: number; orders: number }[]; topProducts: { name: string; units: number; revenue: number }[]; latest: any[]; lowStock: { name: string; color: string; size: string; stock: number }[] }
const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days']] as const;
const INK = '#7F5F2B'; // brass-deep: single series, contrast 5.1:1 on the light surface

function fillDays(daily: Summary['daily'], days: number) {
  const m = new Map(daily.map((d) => [d.date, d]));
  return Array.from({ length: days }, (_, i) => {
    const dt = new Date(); dt.setDate(dt.getDate() - (days - 1 - i));
    const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(dt);
    return { date: key, label: key.slice(5), revenue: m.get(key)?.revenue ?? 0, orders: m.get(key)?.orders ?? 0 };
  });
}

export default function DashboardPage() {
  const [range, setRange] = useState<'today' | '7d' | '30d'>('7d');
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['admin', 'summary', range], refetchInterval: 60_000, queryFn: async () => (await api.get<Summary>(`/admin/analytics/summary?range=${range}`)).data });
  const days = range === 'today' ? 1 : range === '30d' ? 30 : 7;
  const series = data ? fillDays(data.daily, Math.max(days, 2)) : [];
  const max = Math.max(...series.map((s) => s.revenue), 0);
  const kpi = [
    { l: 'Revenue', v: data ? formatPrice(data.revenue) : '', note: 'excludes cancelled & returned' },
    { l: 'Orders', v: data?.orders ?? '', note: `${data?.byStatus.cancelled ?? 0} cancelled` },
    { l: 'Avg. order', v: data ? formatPrice(data.aov) : '', note: 'revenue / orders' },
  ];
  if (isError) return <ErrorState title="Could not load the dashboard." message="The server did not accept the request. Your orders are safe in the database. Sign in again, or check the API connection." onRetry={() => refetch()} />;
  return (
    <>
      <PageHeader title="Dashboard" sub="How the shop is doing">
        <div role="tablist" aria-label="Range" className="inline-flex rounded-xs border border-line bg-surface p-0.5">
          {RANGES.map(([k, l]) => <button key={k} role="tab" aria-selected={range === k} onClick={() => setRange(k)} className={cn('label-caps tap rounded-[2px] px-3.5', range === k ? 'bg-ink text-bone' : 'text-muted hover:text-ink')}>{l}</button>)}
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/admin/orders?status=pending" className={cn('rounded-sm border p-5 transition-colors', (data?.pending ?? 0) > 0 ? 'border-[#B8935A] bg-[#F6E7C8]' : 'border-line bg-surface')}>
          <p className="label-caps text-muted">Pending orders</p>
          <p className="numeral mt-3 text-5xl">{isLoading ? <Skeleton className="h-12 w-16" /> : data?.pending}</p>
          <p className="mt-2 text-xs text-muted">Needs confirmation</p>
        </Link>
        {kpi.map((k) => (
          <div key={k.l} className="rounded-sm border border-line bg-surface p-5"><p className="label-caps text-muted">{k.l}</p>
            <p className="numeral mt-3 text-5xl tabular-nums">{isLoading ? <Skeleton className="h-12 w-28" /> : k.v}</p><p className="mt-2 text-xs text-muted">{k.note}</p></div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title={`Revenue, last ${days === 1 ? 'day' : days + ' days'}`}>
          {isLoading ? <Skeleton className="h-64 w-full" /> : max === 0 ? <Empty>No revenue in this range yet.</Empty> : (
            <>
              <div className="h-64" role="img" aria-label={`Bar chart of daily revenue in taka. Highest day ${formatPrice(max)}.`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="30%">
                    <CartesianGrid vertical={false} stroke="rgba(14,14,14,.08)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'rgba(14,14,14,.2)' }} tick={{ fontSize: 11, fill: '#5f5a52' }} interval={series.length > 10 ? 'preserveStartEnd' : 0} />
                    <YAxis tickLine={false} axisLine={false} width={56} tick={{ fontSize: 11, fill: '#5f5a52' }} tickFormatter={(v) => (v >= 1000 ? `৳${v / 1000}k` : `৳${v}`)} />
                    <Tooltip cursor={{ fill: 'rgba(14,14,14,.05)' }} content={({ active, payload }) => active && payload?.[0] ? (
                      <div className="rounded-xs border border-line bg-surface px-3 py-2 text-sm shadow"><p className="label-caps text-muted">{payload[0].payload.date}</p><p className="font-semibold">{formatPrice(payload[0].payload.revenue)}</p><p className="text-muted">{payload[0].payload.orders} orders</p></div>) : null} />
                    <Bar dataKey="revenue" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <details className="mt-3 text-sm"><summary className="cursor-pointer text-muted">View as table</summary>
                <table className="mt-2 w-full text-left"><thead><tr className="text-muted"><th className="py-1">Date</th><th>Orders</th><th className="text-right">Revenue</th></tr></thead><tbody>{series.map((s) => <tr key={s.date} className="border-t border-line"><td className="py-1">{s.date}</td><td>{s.orders}</td><td className="text-right tabular-nums">{formatPrice(s.revenue)}</td></tr>)}</tbody></table></details>
            </>
          )}
        </Card>

        <Card title="Top products">
          {isLoading ? <Skeleton className="h-40 w-full" /> : data?.topProducts.length ? (
            <ol className="grid gap-4">{data.topProducts.map((t, i) => (
              <li key={t.name} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3"><span className="numeral text-2xl text-muted">{i + 1}</span>
                <div><p className="font-semibold leading-tight">{t.name}</p><div className="mt-1.5 h-1 rounded-full bg-ink/10"><div className="h-full rounded-full" style={{ width: `${(t.units / data.topProducts[0]!.units) * 100}%`, background: INK }} /></div></div>
                <p className="text-right text-sm"><span className="font-semibold">{t.units}</span> sold<br /><span className="text-muted">{formatPrice(t.revenue)}</span></p></li>))}</ol>
          ) : <Empty>No sales yet.</Empty>}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Latest orders" action={<Link to="/admin/orders" className="label-caps text-accent underline underline-offset-4">All orders</Link>}>
          {data?.latest.length ? (
            <div className="-mx-5 overflow-x-auto"><table className="w-full text-sm"><tbody>{data.latest.map((o) => (
              <tr key={o._id} className="border-t border-line first:border-0 hover:bg-ink/[.03]"><td className="px-5 py-3"><Link to={`/admin/orders/${o._id}`} className="font-semibold underline-offset-4 hover:underline">{o.orderNumber}</Link></td><td className="px-2">{o.customer?.name}</td><td className="px-2"><StatusBadge status={o.status} /></td><td className="px-2 text-right tabular-nums">{formatPrice(o.total)}</td><td className="px-5 text-right text-muted">{fmtDate(o.createdAt)}</td></tr>))}</tbody></table></div>
          ) : <Empty>No orders yet. Share the store link.</Empty>}
        </Card>
        <Card title="Low stock (5 or fewer)">
          {data?.lowStock.length ? <ul className="grid gap-2.5 text-sm">{data.lowStock.map((l, i) => (
            <li key={i} className="flex items-center justify-between gap-3"><span>{l.name} · {l.color} · {l.size}</span><span className={cn('flex items-center gap-1.5 font-semibold', l.stock === 0 ? 'text-oxblood' : '')}>{l.stock === 0 && <AlertTriangle size={14} aria-hidden />}{l.stock === 0 ? 'Out' : l.stock}</span></li>))}</ul>
            : <Empty>Everything is stocked.</Empty>}
        </Card>
      </div>
    </>
  );
}

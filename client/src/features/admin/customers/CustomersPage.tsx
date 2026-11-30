import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { Sheet, Skeleton } from '@/shared/ui';
import { Empty, PageHeader, Pagination, StatusBadge, Td, Th, fmtDate } from '../ui';

interface Cust { phone: string; name: string; district: string; address: string; orderCount: number; totalSpent: number; lastOrder: string }

export default function CustomersPage() {
  const [page, setPage] = useState(1); const [q, setQ] = useState(''); const [open, setOpen] = useState<Cust | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'customers', page, q], placeholderData: (p) => p, queryFn: () => api.get<Cust[]>(`/admin/customers?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`) });
  const orders = useQuery({ queryKey: ['admin', 'customer-orders', open?.phone], enabled: !!open, queryFn: async () => (await api.get<any[]>(`/admin/customers/${open!.phone}/orders`)).data });
  const rows = data?.data ?? [];
  return (
    <>
      <PageHeader title="Customers" sub="Grouped by phone number" />
      <label className="mb-4 block"><span className="sr-only">Search customers</span><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name or phone" className="tap w-full max-w-sm rounded-xs border border-line bg-surface px-3 text-sm" /></label>
      <div className="overflow-x-auto rounded-sm border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm"><thead className="border-b border-line"><tr><Th>Customer</Th><Th>District</Th><Th className="text-right">Orders</Th><Th className="text-right">Spent</Th><Th>Last order</Th></tr></thead>
          <tbody>{isLoading && <tr><td colSpan={5} className="p-3"><Skeleton className="h-10 w-full" /></td></tr>}
            {rows.map((c) => (
              <tr key={c.phone} className="cursor-pointer border-t border-line hover:bg-ink/[.03]" onClick={() => setOpen(c)}>
                <Td><button className="text-left" onClick={() => setOpen(c)}><b className="font-semibold">{c.name}</b><br /><span className="text-muted">{c.phone}</span></button></Td>
                <Td>{c.district}</Td><Td className="text-right tabular-nums">{c.orderCount}</Td><Td className="text-right tabular-nums">{formatPrice(c.totalSpent)}</Td><Td className="whitespace-nowrap text-muted">{fmtDate(c.lastOrder)}</Td></tr>))}</tbody></table>
        {!isLoading && !rows.length && <Empty>No customers yet.</Empty>}
      </div>
      <Pagination page={page} pages={data?.meta?.pages ?? 1} onPage={setPage} />
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? 'Customer'}>
        {open && <div className="text-sm"><p>{open.phone}</p><p className="text-muted">{open.address}, {open.district}</p>
          <h3 className="label-caps mb-2 mt-6 text-muted">Order history</h3>
          {orders.isLoading ? <Skeleton className="h-20 w-full" /> : <ul className="divide-y divide-line">{orders.data?.map((o) => <li key={o._id} className="flex items-center justify-between gap-3 py-3"><span><Link onClick={() => setOpen(null)} to={`/admin/orders/${o._id}`} className="font-semibold underline-offset-4 hover:underline">{o.orderNumber}</Link><br /><span className="text-muted">{fmtDate(o.createdAt)}</span></span><span className="text-right"><StatusBadge status={o.status} /><br /><span className="tabular-nums">{formatPrice(o.total)}</span></span></li>)}</ul>}</div>}
      </Sheet>
    </>
  );
}

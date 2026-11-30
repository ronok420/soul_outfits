import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { api } from '@/shared/lib/apiClient';
import { Button, Input, Select, toast } from '@/shared/ui';
import { notifyError, useMe } from '../api';
import { Card, PageHeader } from '../ui';

export default function AdminsPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const owner = me?.role === 'owner';
  const list = useQuery({ queryKey: ['admin', 'admins'], enabled: owner, queryFn: async () => (await api.get<any[]>('/admin/admins')).data });
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [pw, setPw] = useState({ current: '', next: '' });
  const add = useMutation({ mutationFn: () => api.post('/admin/admins', f), onSuccess: () => { setF({ name: '', email: '', password: '', role: 'staff' }); toast('Account created'); qc.invalidateQueries({ queryKey: ['admin', 'admins'] }); }, onError: notifyError });
  const del = useMutation({ mutationFn: (id: string) => api.del(`/admin/admins/${id}`), onSuccess: () => { toast('Account removed'); qc.invalidateQueries({ queryKey: ['admin', 'admins'] }); }, onError: notifyError });
  const change = useMutation({ mutationFn: () => api.post('/auth/change-password', pw), onSuccess: () => { toast('Password changed. Signing you out…'); setTimeout(() => { api.post('/auth/logout').finally(() => { qc.clear(); location.assign('/admin/login'); }); }, 1200); }, onError: notifyError });
  return (
    <>
      <PageHeader title="Account & team" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Change my password">
          <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); change.mutate(); }}>
            <Input label="Current password" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <Input label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <div><Button type="submit" loading={change.isPending} disabled={!pw.current || pw.next.length < 10}>Change password</Button></div>
          </form>
        </Card>
        {owner ? (
          <Card title="Staff accounts">
            <ul className="divide-y divide-line">{list.data?.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span><b className="font-semibold">{a.name}</b> <span className="rounded-xs bg-ink/8 px-1.5 py-0.5 text-[0.625rem] font-bold uppercase">{a.role}</span><br /><span className="text-muted">{a.email}</span></span>
                {a.id !== me?.id && <button aria-label={`Remove ${a.name}`} onClick={() => confirm(`Remove ${a.name}?`) && del.mutate(a.id)} className="tap grid place-items-center rounded-full text-oxblood hover:bg-ink/8"><Trash2 size={16} /></button>}</li>))}</ul>
            <form className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
              <Input label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><Input label="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              <Input label="Temporary password" type="password" autoComplete="new-password" hint="At least 10 characters" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
              <Select label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="staff">Staff (orders and products)</option><option value="owner">Owner (everything)</option></Select>
              <div className="sm:col-span-2"><Button type="submit" loading={add.isPending} disabled={f.name.trim().length < 2 || !f.email || f.password.length < 10}>Add account</Button></div>
            </form>
          </Card>
        ) : <Card title="Team"><p className="text-sm text-muted">Only the owner can add or remove staff accounts.</p></Card>}
      </div>
    </>
  );
}

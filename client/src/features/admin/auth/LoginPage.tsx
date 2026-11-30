import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Input } from '@/shared/ui';
import { Logo } from '@/shared/ui/Logo';
import { api, ApiError } from '@/shared/lib/apiClient';
import { useSeo } from '@/shared/hooks/useSeo';
import { useMe, type Me } from '../api';

export default function LoginPage() {
  useSeo({ title: 'Admin sign in' });
  const nav = useNavigate();
  const loc = useLocation();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (me) return <Navigate to="/admin" replace />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post<Me>('/auth/login', { email: email.trim(), password });
      qc.setQueryData(['admin', 'me'], data);
      nav((loc.state as { from?: string } | null)?.from ?? '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? (err.status === 429 ? 'Too many attempts. Wait a few minutes and try again.' : err.status === 423 ? err.message : err.status === 400 ? 'Enter a valid email and password.' : err.message) : 'Could not reach the server.');
    } finally { setBusy(false); }
  };
  return (
    <main className="force-light grid min-h-dvh place-items-center bg-[#141414] px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-sm bg-[#F4F3F0] p-8 text-ink" aria-label="Admin sign in">
        <div className="-mx-8 -mt-8 mb-8 grid place-items-center rounded-t-sm bg-[#141414] py-8"><Logo height={64} /></div>
        <h1 className="font-display text-3xl">Admin sign in</h1>
        <p className="mt-1 text-sm text-muted">Authorised staff only.</p>
        <div className="mt-6 grid gap-4">
          <Input label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <Button type="submit" full size="lg" className="mt-6" loading={busy}>Sign in</Button>
      </form>
    </main>
  );
}

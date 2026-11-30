import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '@/shared/ui';
import { useMe } from '../api';

export function RequireAdmin() {
  const { data, isLoading } = useMe();
  const loc = useLocation();
  if (isLoading) return <div className="p-10"><Skeleton className="h-10 w-64" /></div>;
  if (!data) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

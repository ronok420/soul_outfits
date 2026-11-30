import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { StoreLayout } from './layouts/StoreLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { Skeleton } from '@/shared/ui';

const lz = (f: () => Promise<{ default: React.ComponentType<any> }>) => lazy(f);
const Home = lz(() => import('@/features/home/HomePage'));
const Shop = lz(() => import('@/features/catalog/ShopPage'));
const ProductPage = lz(() => import('@/features/product/ProductPage'));
const CartPage = lz(() => import('@/features/cart/CartPage'));
const Checkout = lz(() => import('@/features/checkout/CheckoutPage'));
const Confirmation = lz(() => import('@/features/checkout/ConfirmationPage'));
const Track = lz(() => import('@/features/order-tracking/TrackPage'));
const AdminLogin = lz(() => import('@/features/admin/auth/LoginPage'));
const RequireAdmin = lz(() => import('@/features/admin/auth/RequireAdmin').then((m) => ({ default: m.RequireAdmin })));
const AdminDash = lz(() => import('@/features/admin/dashboard/DashboardPage'));
const AdminOrders = lz(() => import('@/features/admin/orders/OrdersPage'));
const AdminOrder = lz(() => import('@/features/admin/orders/OrderDetailPage'));
const AdminProducts = lz(() => import('@/features/admin/products/ProductsPage'));
const AdminProduct = lz(() => import('@/features/admin/products/ProductEditPage'));
const AdminCats = lz(() => import('@/features/admin/categories/CategoriesPage'));
const AdminCustomers = lz(() => import('@/features/admin/customers/CustomersPage'));
const AdminSettings = lz(() => import('@/features/admin/settings/SettingsPage'));
const AdminAccount = lz(() => import('@/features/admin/admins/AdminsPage'));
const Wishlist = lz(() => import('@/features/wishlist/WishlistPage'));
const NotFound = lz(() => import('@/features/design/NotFound'));
const Design = lz(() => import('@/features/design/DesignPreview'));

const page = (C: React.ComponentType<any>, props?: object) => (
  <Suspense fallback={<div className="mx-auto max-w-[1500px] p-10"><Skeleton className="h-64 w-full" /></div>}><C {...props} /></Suspense>
);

const router = createBrowserRouter([
  { path: '/design', element: page(Design) },
  {
    element: <StoreLayout />,
    children: [
      { index: true, element: page(Home) },
      { path: 'shop', element: page(Shop) },
      { path: 'product/:slug', element: page(ProductPage) },
      { path: 'wishlist', element: page(Wishlist) },
      { path: 'cart', element: page(CartPage) },
      { path: 'checkout', element: page(Checkout) },
      { path: 'order/:orderNumber', element: page(Confirmation) },
      { path: 'track', element: page(Track) },
      { path: '*', element: page(NotFound) },
    ],
  },
  { path: 'admin/login', element: page(AdminLogin) },
  {
    path: 'admin',
    element: page(RequireAdmin),
    children: [{
      element: <AdminLayout />,
      children: [
        { index: true, element: page(AdminDash) },
        { path: 'orders', element: page(AdminOrders) },
        { path: 'orders/:id', element: page(AdminOrder) },
        { path: 'products', element: page(AdminProducts) },
        { path: 'products/:id', element: page(AdminProduct) },
        { path: 'categories', element: page(AdminCats) },
        { path: 'customers', element: page(AdminCustomers) },
        { path: 'settings', element: page(AdminSettings) },
        { path: 'account', element: page(AdminAccount) },
      ],
    }],
  },
]);
export const AppRouter = () => <RouterProvider router={router} />;

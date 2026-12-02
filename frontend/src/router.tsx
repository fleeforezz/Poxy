import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { LandingPage } from '@/pages/public/LandingPage';
import { PricingPage } from '@/pages/public/PricingPage';
import { FeaturesPage } from '@/pages/public/FeaturesPage';
import { GuidePage } from '@/pages/public/GuidePage';
import { UseCasesPage } from '@/pages/public/UseCasesPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { RouteErrorPage } from '@/pages/public/RouteErrorPage';
import { DashboardPage } from '@/pages/portal/DashboardPage';
import { VpsListPage } from '@/pages/portal/VpsListPage';
import { CheckoutPage } from '@/pages/portal/CheckoutPage';
import { OrderPayPage } from '@/pages/portal/OrderPayPage';
import { VpsDetailPage } from '@/pages/portal/VpsDetailPage';
import { VpsRenewPage } from '@/pages/portal/VpsRenewPage';
import { OrdersPage } from '@/pages/portal/OrdersPage';
import { ProfilePage } from '@/pages/portal/ProfilePage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminIpsPage } from '@/pages/admin/AdminIpsPage';
import { AdminJobsPage } from '@/pages/admin/AdminJobsPage';
import { AdminNodeDetailPage } from '@/pages/admin/AdminNodeDetailPage';
import { AdminNodesPage } from '@/pages/admin/AdminNodesPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminPlansPage } from '@/pages/admin/AdminPlansPage';
import { AdminTemplatesPage } from '@/pages/admin/AdminTemplatesPage';
import { AdminVpsPage } from '@/pages/admin/AdminVpsPage';

function ProtectedRoute() {
  const token = useAuthStore((s) => s.accessToken);
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function AdminRoute() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/app" replace />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/pricing', element: <PricingPage /> },
      { path: '/features', element: <FeaturesPage /> },
      { path: '/guide', element: <GuidePage /> },
      { path: '/use-cases', element: <UseCasesPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/app',
        element: <DashboardLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'vps', element: <VpsListPage /> },
          { path: 'vps/new', element: <CheckoutPage /> },
          { path: 'vps/:id', element: <VpsDetailPage /> },
          { path: 'vps/:id/renew', element: <VpsRenewPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:id/pay', element: <OrderPayPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
  {
    element: <AdminRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/admin',
        element: <DashboardLayout admin />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'nodes', element: <AdminNodesPage /> },
          { path: 'nodes/:id', element: <AdminNodeDetailPage /> },
          { path: 'plans', element: <AdminPlansPage /> },
          { path: 'os-templates', element: <AdminTemplatesPage /> },
          { path: 'ip-pools', element: <AdminIpsPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'payments', element: <AdminPaymentsPage /> },
          { path: 'vps', element: <AdminVpsPage /> },
          { path: 'jobs', element: <AdminJobsPage /> },
        ],
      },
    ],
  },
]);

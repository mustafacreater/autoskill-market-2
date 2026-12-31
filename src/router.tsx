import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { FindServicesPage } from './pages/FindServicesPage';
import { CategoryPage } from './pages/CategoryPage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import {
  AdminDashboardPage,
  CustomerDashboardPage,
} from './pages/dashboards';
import { DashboardSectionPage } from './pages/DashboardSectionPage';
import { ProfileSectionPage } from './pages/ProfileSectionPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { CustomerBookingsPage } from './pages/CustomerBookingsPage';
import { CustomerReviewsPage } from './pages/CustomerReviewsPage';
import { TechnicianDashboardOverviewPage } from './pages/TechnicianDashboardOverviewPage';
import { TechnicianJobsPage } from './pages/TechnicianJobsPage';
import { TechnicianPortfolioPage } from './pages/TechnicianPortfolioPage';
import { TechnicianServicesPage } from './pages/TechnicianServicesPage';
import { CompanyPage } from './pages/CompanyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RouteErrorPage } from './pages/RouteErrorPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: 'find', element: <FindServicesPage /> },
      { path: 'categories/:slug', element: <CategoryPage /> },
      { path: 'about', element: <CompanyPage page="about" /> },
      { path: 'contact', element: <CompanyPage page="contact" /> },
      { path: 'coming-soon', element: <ComingSoonPage /> },
      { path: 'sign-in', element: <AuthPage mode="signin" /> },
      { path: 'register', element: <AuthPage mode="register" /> },
      { path: 'dashboard', element: <Navigate to="/dashboard/customer" replace /> },
      {
        path: 'dashboard/customer',
        element: <DashboardLayout role="customer" />,
        children: [
          { index: true, element: <CustomerDashboardPage /> },
          { path: 'bookings', element: <CustomerBookingsPage /> },
          { path: 'reviews', element: <CustomerReviewsPage /> },
          { path: 'profile', element: <ProfileSectionPage role="customer" /> },
          { path: 'settings', element: <ProfileSettingsPage role="customer" /> },
        ],
      },
      {
        path: 'dashboard/technician',
        element: <DashboardLayout role="technician" />,
        children: [
          { index: true, element: <TechnicianDashboardOverviewPage /> },
          { path: 'jobs', element: <TechnicianJobsPage /> },
          { path: 'portfolio', element: <TechnicianPortfolioPage /> },
          { path: 'services', element: <TechnicianServicesPage /> },
          { path: 'profile', element: <ProfileSectionPage role="technician" /> },
          { path: 'settings', element: <ProfileSettingsPage role="technician" /> },
        ],
      },
      {
        path: 'dashboard/admin',
        element: <DashboardLayout role="admin" />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'users', element: <DashboardSectionPage role="admin" section="Users" /> },
          { path: 'reports', element: <DashboardSectionPage role="admin" section="Reports" /> },
          { path: 'settings', element: <DashboardSectionPage role="admin" section="Settings" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

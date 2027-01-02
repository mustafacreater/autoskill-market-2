import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { RouteErrorPage } from './pages/RouteErrorPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/',
        lazy: async () => {
          const { HomePage } = await import('./pages/HomePage');
          return { Component: HomePage };
        },
      },
      {
        path: 'find',
        lazy: async () => {
          const { FindServicesPage } = await import('./pages/FindServicesPage');
          return { Component: FindServicesPage };
        },
      },
      {
        path: 'technicians/:id',
        lazy: async () => {
          const { TechnicianPublicProfilePage } = await import('./pages/TechnicianPublicProfilePage');
          return { Component: TechnicianPublicProfilePage };
        },
      },
      {
        path: 'categories/:slug',
        lazy: async () => {
          const { CategoryPage } = await import('./pages/CategoryPage');
          return { Component: CategoryPage };
        },
      },
      {
        path: 'about',
        lazy: async () => {
          const { CompanyPage } = await import('./pages/CompanyPage');
          return { Component: () => <CompanyPage page="about" /> };
        },
      },
      {
        path: 'contact',
        lazy: async () => {
          const { CompanyPage } = await import('./pages/CompanyPage');
          return { Component: () => <CompanyPage page="contact" /> };
        },
      },
      {
        path: 'coming-soon',
        lazy: async () => {
          const { ComingSoonPage } = await import('./pages/ComingSoonPage');
          return { Component: ComingSoonPage };
        },
      },
      {
        path: 'sign-in',
        lazy: async () => {
          const { AuthPage } = await import('./pages/AuthPage');
          return { Component: () => <AuthPage mode="signin" /> };
        },
      },
      {
        path: 'forgot-password',
        lazy: async () => {
          const { PasswordRecoveryPage } = await import('./pages/PasswordRecoveryPage');
          return { Component: () => <PasswordRecoveryPage mode="request" /> };
        },
      },
      {
        path: 'reset-password',
        lazy: async () => {
          const { PasswordRecoveryPage } = await import('./pages/PasswordRecoveryPage');
          return { Component: () => <PasswordRecoveryPage mode="reset" /> };
        },
      },
      {
        path: 'register',
        lazy: async () => {
          const { AuthPage } = await import('./pages/AuthPage');
          return { Component: () => <AuthPage mode="register" /> };
        },
      },
      { path: 'dashboard', element: <Navigate to="/dashboard/customer" replace /> },
      {
        path: 'dashboard/customer',
        element: <DashboardLayout role="customer" />,
        children: [
          {
            index: true,
            lazy: async () => {
              const { CustomerDashboardPage } = await import('./pages/dashboards');
              return { Component: CustomerDashboardPage };
            },
          },
          {
            path: 'bookings',
            lazy: async () => {
              const { CustomerBookingsPage } = await import('./pages/CustomerBookingsPage');
              return { Component: CustomerBookingsPage };
            },
          },
          {
            path: 'reviews',
            lazy: async () => {
              const { CustomerReviewsPage } = await import('./pages/CustomerReviewsPage');
              return { Component: CustomerReviewsPage };
            },
          },
          {
            path: 'profile',
            lazy: async () => {
              const { ProfileSectionPage } = await import('./pages/ProfileSectionPage');
              return { Component: () => <ProfileSectionPage role="customer" /> };
            },
          },
          {
            path: 'settings',
            lazy: async () => {
              const { ProfileSettingsPage } = await import('./pages/ProfileSettingsPage');
              return { Component: () => <ProfileSettingsPage role="customer" /> };
            },
          },
        ],
      },
      {
        path: 'dashboard/technician',
        element: <DashboardLayout role="technician" />,
        children: [
          {
            index: true,
            lazy: async () => {
              const { TechnicianDashboardOverviewPage } = await import('./pages/TechnicianDashboardOverviewPage');
              return { Component: TechnicianDashboardOverviewPage };
            },
          },
          {
            path: 'jobs',
            lazy: async () => {
              const { TechnicianJobsPage } = await import('./pages/TechnicianJobsPage');
              return { Component: TechnicianJobsPage };
            },
          },
          {
            path: 'portfolio',
            lazy: async () => {
              const { TechnicianPortfolioPage } = await import('./pages/TechnicianPortfolioPage');
              return { Component: TechnicianPortfolioPage };
            },
          },
          {
            path: 'services',
            lazy: async () => {
              const { TechnicianServicesPage } = await import('./pages/TechnicianServicesPage');
              return { Component: TechnicianServicesPage };
            },
          },
          {
            path: 'profile',
            lazy: async () => {
              const { ProfileSectionPage } = await import('./pages/ProfileSectionPage');
              return { Component: () => <ProfileSectionPage role="technician" /> };
            },
          },
          {
            path: 'settings',
            lazy: async () => {
              const { ProfileSettingsPage } = await import('./pages/ProfileSettingsPage');
              return { Component: () => <ProfileSettingsPage role="technician" /> };
            },
          },
        ],
      },
      {
        path: 'dashboard/admin',
        element: <DashboardLayout role="admin" />,
        children: [
          {
            index: true,
            lazy: async () => {
              const { AdminDashboardPage } = await import('./pages/dashboards');
              return { Component: AdminDashboardPage };
            },
          },
          {
            path: 'users',
            lazy: async () => {
              const { DashboardSectionPage } = await import('./pages/DashboardSectionPage');
              return { Component: () => <DashboardSectionPage role="admin" section="Users" /> };
            },
          },
          {
            path: 'reports',
            lazy: async () => {
              const { AdminReportsPage } = await import('./pages/AdminReportsPage');
              return { Component: AdminReportsPage };
            },
          },
          {
            path: 'settings',
            lazy: async () => {
              const { DashboardSectionPage } = await import('./pages/DashboardSectionPage');
              return { Component: () => <DashboardSectionPage role="admin" section="Settings" /> };
            },
          },
        ],
      },
      {
        path: '*',
        lazy: async () => {
          const { NotFoundPage } = await import('./pages/NotFoundPage');
          return { Component: NotFoundPage };
        },
      },
    ],
  },
]);

import { Link } from 'react-router-dom';
import { ArrowRight, LogIn } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useLanguage } from '../../lib/i18n';

export function SiteHeader() {
  const { t, dir } = useLanguage();
  const dashboardLinks = [
    { to: '/dashboard/customer', label: t('navCustomer') },
    { to: '/dashboard/technician', label: t('navTechnician') },
    { to: '/dashboard/admin', label: t('navAdmin') },
  ];

  return (
    <header dir={dir} className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7.5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label={t('navDashboards')} className="hidden items-center gap-1 md:flex">
          {dashboardLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-navy-100 transition-colors hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
        <Link
          to="/sign-in"
          className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-navy-100 transition-colors hover:bg-white/5 hover:text-white sm:inline-flex"
        >
          <LogIn className="h-4 w-4" aria-hidden />
          {t('authSignInButton')}
        </Link>
        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 rounded-lg bg-electric-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-electric-900/40 transition-colors hover:bg-electric-600 sm:px-4 sm:py-2.5"
        >
          {t('getStarted')}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </Link>
        </div>
      </div>
    </header>
  );
}

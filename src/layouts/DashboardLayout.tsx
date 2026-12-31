import { Outlet } from 'react-router-dom';
import { DashboardNav, type DashboardRole } from '../components/layout/DashboardNav';
import { Logo } from '../components/ui/Logo';
import { useLanguage } from '../lib/i18n';

const roleLabels: Record<DashboardRole, 'navCustomer' | 'navTechnician' | 'navAdmin'> = {
  customer: 'navCustomer',
  technician: 'navTechnician',
  admin: 'navAdmin',
};

interface DashboardLayoutProps {
  role: DashboardRole;
}

export function DashboardLayout({ role }: DashboardLayoutProps) {
  const { t, dir } = useLanguage();
  return (
    <div dir={dir} className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7.5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-navy-100 ring-1 ring-inset ring-white/15">
            {t(roleLabels[role])} · {t('dashboardEyebrow')}
          </span>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7.5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
          <aside className="lg:w-56 lg:flex-shrink-0">
            <DashboardNav role={role} />
          </aside>
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

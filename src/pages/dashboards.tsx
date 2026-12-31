import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarClock, ClipboardList, Settings, ShieldCheck, UserRound, Users, BarChart3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n';
import type { DashboardRole } from '../components/layout/DashboardNav';

interface DashboardCard {
  title: TranslationKey;
  description: TranslationKey;
  to: string;
  icon: LucideIcon;
}

const cards: Record<DashboardRole, DashboardCard[]> = {
  customer: [
    { title: 'dashBookings', description: 'dashBookingsDesc', to: '/dashboard/customer/bookings', icon: CalendarClock },
    { title: 'dashProfile', description: 'dashProfileDesc', to: '/dashboard/customer/profile', icon: UserRound },
    { title: 'dashSettings', description: 'dashSettingsDesc', to: '/dashboard/customer/settings', icon: Settings },
  ],
  technician: [
    { title: 'dashJobs', description: 'dashJobsDesc', to: '/dashboard/technician/jobs', icon: ClipboardList },
    { title: 'dashProfile', description: 'dashProfileDesc', to: '/dashboard/technician/profile', icon: UserRound },
    { title: 'dashSettings', description: 'dashSettingsDesc', to: '/dashboard/technician/settings', icon: Settings },
  ],
  admin: [
    { title: 'dashUsers', description: 'dashUsersDesc', to: '/dashboard/admin/users', icon: Users },
    { title: 'dashReports', description: 'dashReportsDesc', to: '/dashboard/admin/reports', icon: BarChart3 },
    { title: 'dashSettings', description: 'dashSettingsDesc', to: '/dashboard/admin/settings', icon: Settings },
  ],
};

const roleTitle: Record<DashboardRole, TranslationKey> = {
  customer: 'dashCustomerTitle',
  technician: 'dashTechnicianTitle',
  admin: 'dashAdminTitle',
};

export function DashboardHome({ role }: { role: DashboardRole }) {
  const { t, dir } = useLanguage();
  return (
    <div dir={dir} className="space-y-7">
      <section className="relative overflow-hidden rounded-2xl border border-electric-500/20 bg-gradient-to-br from-navy-900 via-navy-900 to-electric-950/50 p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -end-12 -top-16 h-48 w-48 rounded-full bg-electric-500/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric-400">{t('dashboardEyebrow')}</p>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t(roleTitle[role])}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-100 sm:text-base">{t('dashboardWelcome')}</p>
        </div>
      </section>

      <section className="rounded-xl border border-warning-500/25 bg-warning-500/5 p-4 sm:p-5" aria-live="polite">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning-500/10 text-warning-400">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">{t('dashboardSetupTitle')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-navy-200">{t('dashboardSetupDescription')}</p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">{t('dashboardWorkspaceTitle')}</h2>
          <p className="mt-1 text-sm text-navy-300">{t('dashboardWorkspaceSubtitle')}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards[role].map((card) => (
            <Link key={card.to} to={card.to} className="group rounded-xl border border-white/10 bg-navy-900/60 p-5 transition-all hover:-translate-y-0.5 hover:border-electric-500/40 hover:bg-navy-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-electric-400">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-electric-500/15 text-electric-400 ring-1 ring-inset ring-electric-500/20">
                  <card.icon className="h-5 w-5" aria-hidden />
                </span>
                <ArrowUpRight className="h-4 w-4 text-navy-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:rotate-[-90deg]" aria-hidden />
              </div>
              <h3 className="mt-5 text-base font-semibold text-white">{t(card.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-200">{t(card.description)}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function CustomerDashboardPage() { return <DashboardHome role="customer" />; }
export function TechnicianDashboardPage() { return <DashboardHome role="technician" />; }
export function AdminDashboardPage() { return <DashboardHome role="admin" />; }

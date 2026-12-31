import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CircleHelp, Construction } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n';
import type { DashboardRole } from '../components/layout/DashboardNav';

interface DashboardSectionPageProps {
  section: string;
  role: DashboardRole;
}

const sectionKeys: Record<string, TranslationKey> = {
  Bookings: 'sectionBookings',
  Jobs: 'sectionJobs',
  Profile: 'sectionProfile',
  Settings: 'sectionSettings',
  Users: 'sectionUsers',
  Reports: 'sectionReports',
};

const roleHomes: Record<DashboardRole, string> = {
  customer: '/dashboard/customer',
  technician: '/dashboard/technician',
  admin: '/dashboard/admin',
};

export function DashboardSectionPage({ section, role }: DashboardSectionPageProps) {
  const { t, dir } = useLanguage();
  const title = sectionKeys[section] ? t(sectionKeys[section]) : section;
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft;

  return (
    <div dir={dir} className="mx-auto max-w-3xl">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">
        <CircleHelp className="h-4 w-4" aria-hidden />
        {t('dashboardEyebrow')}
      </div>
      <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{title}</h1>
      <p className="mt-2 text-sm text-navy-300">{t('sectionIntro')}</p>

      <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-electric-500/15 text-electric-400 ring-1 ring-inset ring-electric-500/20">
          <Construction className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-5 text-lg font-semibold text-white">{t('sectionSetupTitle')}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-navy-200">{t('sectionSetupDescription')}</p>
        <Link to={roleHomes[role]} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-electric-600">
          <BackIcon className="h-4 w-4" aria-hidden />
          {t('backToOverview')}
        </Link>
      </div>
    </div>
  );
}

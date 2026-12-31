import { NavLink } from 'react-router-dom';
import { BarChart3, CalendarClock, LayoutDashboard, Settings, User, Users, BriefcaseBusiness, Star, Images, Wrench, type LucideIcon } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

export type DashboardRole = 'customer' | 'technician' | 'admin';

interface NavItem {
  to: string;
  label: 'navOverview' | 'navBookings' | 'navReviews' | 'navJobs' | 'navPortfolio' | 'navServices' | 'navProfile' | 'navSettings' | 'navUsers' | 'navReports';
  icon: LucideIcon;
}

const navByRole: Record<DashboardRole, NavItem[]> = {
  customer: [
    { to: '.', label: 'navOverview', icon: LayoutDashboard },
    { to: 'bookings', label: 'navBookings', icon: CalendarClock },
    { to: 'reviews', label: 'navReviews', icon: Star },
    { to: 'profile', label: 'navProfile', icon: User },
    { to: 'settings', label: 'navSettings', icon: Settings },
  ],
  technician: [
    { to: '.', label: 'navOverview', icon: LayoutDashboard },
    { to: 'jobs', label: 'navJobs', icon: BriefcaseBusiness },
    { to: 'portfolio', label: 'navPortfolio', icon: Images },
    { to: 'services', label: 'navServices', icon: Wrench },
    { to: 'profile', label: 'navProfile', icon: User },
    { to: 'settings', label: 'navSettings', icon: Settings },
  ],
  admin: [
    { to: '.', label: 'navOverview', icon: LayoutDashboard },
    { to: 'users', label: 'navUsers', icon: Users },
    { to: 'reports', label: 'navReports', icon: BarChart3 },
    { to: 'settings', label: 'navSettings', icon: Settings },
  ],
};

export function DashboardNav({ role, onNavigate }: { role: DashboardRole; onNavigate?: () => void }) {
  const { t, dir } = useLanguage();
  return (
    <nav dir={dir} aria-label={t('navDashboards')} className="flex flex-col gap-1 rounded-xl border border-white/10 bg-navy-900/50 p-2">
      {navByRole[role].map((item) => (
        <NavLink key={item.to} to={item.to} end={item.to === '.'} onClick={onNavigate} className={({ isActive }) =>
          `flex min-h-10 flex-shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-electric-400 ${isActive ? 'bg-electric-500/15 text-electric-300 ring-1 ring-inset ring-electric-500/30' : 'text-navy-100 hover:bg-white/5 hover:text-white'}`
        }>
          <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
          {t(item.label)}
        </NavLink>
      ))}
    </nav>
  );
}

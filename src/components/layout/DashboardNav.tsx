import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  CalendarClock,
  LayoutDashboard,
  Settings,
  User,
  type LucideIcon,
} from 'lucide-react';

export type DashboardRole = 'customer' | 'technician' | 'admin';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navByRole: Record<DashboardRole, NavItem[]> = {
  customer: [
    { to: '.', label: 'Overview', icon: LayoutDashboard },
    { to: 'bookings', label: 'Bookings', icon: CalendarClock },
    { to: 'profile', label: 'Profile', icon: User },
    { to: 'settings', label: 'Settings', icon: Settings },
  ],
  technician: [
    { to: '.', label: 'Overview', icon: LayoutDashboard },
    { to: 'jobs', label: 'Jobs', icon: CalendarClock },
    { to: 'profile', label: 'Profile', icon: User },
    { to: 'settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '.', label: 'Overview', icon: LayoutDashboard },
    { to: 'users', label: 'Users', icon: User },
    { to: 'reports', label: 'Reports', icon: BarChart3 },
    { to: 'settings', label: 'Settings', icon: Settings },
  ],
};

interface DashboardNavProps {
  role: DashboardRole;
}

export function DashboardNav({ role }: DashboardNavProps) {
  const items = navByRole[role];

  return (
    <nav aria-label={`${role} dashboard`} className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => (
        <NavLink
          key={item.label}
          to={item.to}
          end={item.to === '.'}
          className={({ isActive }) =>
            `flex flex-shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-electric-500/15 text-electric-300 ring-1 ring-inset ring-electric-500/30'
                : 'text-navy-100 hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <item.icon className="h-[18px] w-[18px]" aria-hidden />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

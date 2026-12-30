import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';
import { useLanguage } from '../../lib/i18n';

const sections = [
  {
    heading: 'Dashboards',
    links: [
      { to: '/dashboard/customer', label: 'Customer dashboard' },
      { to: '/dashboard/technician', label: 'Technician dashboard' },
      { to: '/dashboard/admin', label: 'Admin dashboard' },
    ],
  },
  {
    heading: 'Company',
    links: [{ to: '/coming-soon', label: 'About' }, { to: '/coming-soon', label: 'Contact' }],
  },
];

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-white/10 bg-navy-950">
      <div className="mx-auto max-w-7.5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-200">
              {t('footerTagline')}
            </p>
          </div>
          {sections.map((section) => (
            <nav key={section.heading} aria-label={section.heading}>
              <h3 className="text-sm font-semibold text-white">{section.heading}</h3>
              <ul className="mt-4 space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-navy-200 transition-colors hover:text-electric-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 border-t border-white/10 pt-6 text-sm text-navy-300">
          © {new Date().getFullYear()} AutoSkill Market. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

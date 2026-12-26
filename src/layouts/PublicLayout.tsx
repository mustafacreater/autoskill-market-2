import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { SiteHeader } from '../components/layout/SiteHeader';
import { SiteFooter } from '../components/layout/SiteFooter';
import { useLanguage } from '../lib/i18n';

export function PublicLayout() {
  const { dir, t, toggle } = useLanguage();

  useEffect(() => {
    document.documentElement.lang = dir === 'rtl' ? 'ar' : 'en';
    document.documentElement.dir = dir;
  }, [dir]);

  return (
    <div className="flex min-h-screen flex-col" dir={dir}>
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <button
        type="button"
        onClick={toggle}
        aria-label={dir === 'rtl' ? 'Switch to English' : 'التبديل إلى العربية'}
        className="fixed bottom-5 end-5 z-50 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-navy-900/90 px-4 py-2.5 text-sm font-semibold text-white shadow-lg backdrop-blur transition-colors hover:bg-navy-800"
      >
        <Globe className="h-4 w-4 text-electric-400" aria-hidden />
        {t('languageToggle')}
      </button>
    </div>
  );
}

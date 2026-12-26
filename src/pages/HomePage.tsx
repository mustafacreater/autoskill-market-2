import { ShieldCheck } from 'lucide-react';
import { HeroSearch } from '../components/home/HeroSearch';
import { ServiceCategories } from '../components/home/ServiceCategories';
import { FeaturedTechnicians } from '../components/home/FeaturedTechnicians';
import { UpcomingBookings } from '../components/home/UpcomingBookings';
import { useLanguage } from '../lib/i18n';
import { useSession } from '../lib/useSession';

export function HomePage() {
  const { t } = useLanguage();
  const { session, loading: sessionLoading } = useSession();

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,150,255,0.18),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-7.5xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-20 lg:px-8">
          <p className="animate-fade-in inline-flex items-center gap-2 rounded-full border border-electric-500/30 bg-electric-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-electric-400 sm:text-sm">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {t('heroBadge')}
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl animate-fade-in text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t('heroTitle')}
            <span className="block text-electric-400">{t('heroTitleAccent')}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl animate-fade-in text-base leading-relaxed text-navy-100 sm:text-lg">
            {t('heroSubtitle')}
          </p>
          <HeroSearch />
        </div>
      </section>

      <ServiceCategories />
      <FeaturedTechnicians />
      <UpcomingBookings session={session} sessionLoading={sessionLoading} />
    </>
  );
}

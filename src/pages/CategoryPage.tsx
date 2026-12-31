import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CarFront, House, HardHat, Factory, Sparkles, MonitorCog, Truck } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n';
import { EmptyState } from '../components/ui/EmptyState';

const categories: { slug: string; title: TranslationKey; description: TranslationKey; icon: typeof CarFront }[] = [
  { slug: 'automotive', title: 'categoryAutomotive', description: 'categoryAutomotiveDescription', icon: CarFront },
  { slug: 'home', title: 'categoryHome', description: 'categoryHomeDescription', icon: House },
  { slug: 'construction', title: 'categoryConstruction', description: 'categoryConstructionDescription', icon: HardHat },
  { slug: 'industrial', title: 'categoryIndustrial', description: 'categoryIndustrialDescription', icon: Factory },
  { slug: 'cleaning', title: 'categoryCleaning', description: 'categoryCleaningDescription', icon: Sparkles },
  { slug: 'it-electronics', title: 'categoryIT', description: 'categoryITDescription', icon: MonitorCog },
  { slug: 'transport', title: 'categoryTransport', description: 'categoryTransportDescription', icon: Truck },
];

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, dir } = useLanguage();
  const category = categories.find((item) => item.slug === slug);

  if (!category) return <Navigate to="/find" replace />;

  const Icon = category.icon;

  return (
    <main dir={dir} className="mx-auto min-h-[65vh] max-w-7.5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link to="/find" className="inline-flex items-center gap-2 text-sm font-semibold text-electric-400 hover:text-electric-300">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        {t('findAllCategories')}
      </Link>

      <section className="mx-auto mt-10 max-w-3xl text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/15 text-electric-400 ring-1 ring-inset ring-electric-500/25">
          <Icon className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-3xl font-bold text-white sm:text-4xl">{t(category.title)}</h1>
        <p className="mt-3 text-sm leading-relaxed text-navy-200 sm:text-base">{t(category.description)}</p>
      </section>

      <div className="mx-auto mt-10 max-w-2xl">
        <EmptyState
          title={t('findEmptyTitle')}
          description={t('findDirectoryNote')}
          action={
            <Link to="/find" className="inline-flex items-center gap-2 rounded-xl bg-electric-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-electric-600">
              {t('findAllCategories')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          }
        />
      </div>
    </main>
  );
}

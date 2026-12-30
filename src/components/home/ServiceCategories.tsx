import { Link } from 'react-router-dom';
import { ArrowRight, CarFront, House, HardHat, Factory, Sparkles, MonitorCog, Truck } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';
import type { TranslationKey } from '../../lib/i18n';

interface ServiceCategory {
  key: TranslationKey;
  descriptionKey: TranslationKey;
  slug: string;
  icon: typeof CarFront;
}

const categories: ServiceCategory[] = [
  { key: 'categoryAutomotive', descriptionKey: 'categoryAutomotiveDescription', slug: 'automotive', icon: CarFront },
  { key: 'categoryHome', descriptionKey: 'categoryHomeDescription', slug: 'home', icon: House },
  { key: 'categoryConstruction', descriptionKey: 'categoryConstructionDescription', slug: 'construction', icon: HardHat },
  { key: 'categoryIndustrial', descriptionKey: 'categoryIndustrialDescription', slug: 'industrial', icon: Factory },
  { key: 'categoryCleaning', descriptionKey: 'categoryCleaningDescription', slug: 'cleaning', icon: Sparkles },
  { key: 'categoryIT', descriptionKey: 'categoryITDescription', slug: 'it-electronics', icon: MonitorCog },
  { key: 'categoryTransport', descriptionKey: 'categoryTransportDescription', slug: 'transport', icon: Truck },
];

export function ServiceCategories() {
  const { t } = useLanguage();

  return (
    <section className="mx-auto w-full max-w-7.5xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="categories-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="categories-heading" className="text-2xl font-bold text-white sm:text-3xl">
            {t('categoriesTitle')}
          </h2>
          <p className="mt-2 text-sm text-navy-200 sm:text-base">{t('categoriesSubtitle')}</p>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.key}
            to={`/find?category=${category.slug}`}
            className="group flex min-h-32 flex-col justify-between rounded-xl border border-white/10 bg-navy-900/60 p-4 transition-all hover:border-electric-500/50 hover:bg-navy-900 sm:min-h-40 sm:p-6"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-electric-500/15 ring-1 ring-inset ring-electric-500/30 transition-colors group-hover:bg-electric-500/25">
              <category.icon className="h-5 w-5 text-electric-400 sm:h-6 sm:w-6" aria-hidden />
            </span>
            <span className="mt-4 block">
              <span className="block text-sm font-semibold text-white sm:text-base">
                {t(category.key)}
              </span>
              <span className="mt-1 hidden text-xs text-navy-200 sm:block sm:text-sm">
                {t(category.descriptionKey)}
              </span>
            </span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-electric-400 transition-colors group-hover:text-electric-300 sm:text-sm">
              {t('categoriesCta')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

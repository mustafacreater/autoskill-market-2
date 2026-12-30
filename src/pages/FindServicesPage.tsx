import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, CarFront, House, HardHat, Factory, Sparkles, MonitorCog, Truck } from 'lucide-react';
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

export function FindServicesPage() {
  const { t, dir } = useLanguage();
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => setQuery(params.get('q') ?? ''), [params]);
  const selected = params.get('category');
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return categories.filter((category) => {
      const matchesCategory = !selected || category.slug === selected;
      const searchable = `${t(category.title)} ${t(category.description)}`.toLocaleLowerCase();
      return matchesCategory && (!term || searchable.includes(term));
    });
  }, [query, selected, t]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    if (query.trim()) next.set('q', query.trim()); else next.delete('q');
    setParams(next);
  };

  const chooseCategory = (slug: string | null) => {
    const next = new URLSearchParams(params);
    if (slug) next.set('category', slug); else next.delete('category');
    setParams(next);
  };

  return (
    <div dir={dir} className="mx-auto min-h-[65vh] max-w-7.5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-electric-400">AutoSkill Market</p>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">{t('findTitle')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-navy-200 sm:text-base">{t('findSubtitle')}</p>
        <form onSubmit={submit} role="search" className="mt-7 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">{t('findPlaceholder')}</span>
            <Search className="absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-300" aria-hidden />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('findPlaceholder')} className="h-12 w-full rounded-xl border border-white/10 bg-navy-900 px-12 text-white outline-none focus:border-electric-500 focus:ring-2 focus:ring-electric-500/30" />
          </label>
          <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-electric-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-electric-600">
            {t('searchButton')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </button>
        </form>
      </div>

      <div className="mt-9 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => chooseCategory(null)} aria-pressed={!selected} className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${!selected ? 'bg-electric-500 text-white' : 'border border-white/10 bg-white/5 text-navy-100 hover:bg-white/10'}`}>{t('findAllCategories')}</button>
        {categories.map((category) => (
          <button key={category.slug} type="button" onClick={() => chooseCategory(category.slug)} aria-pressed={selected === category.slug} className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${selected === category.slug ? 'bg-electric-500 text-white' : 'border border-white/10 bg-white/5 text-navy-100 hover:bg-white/10'}`}>
            {t(category.title)}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((category) => (
          <article key={category.slug} className="rounded-2xl border border-white/10 bg-navy-900/60 p-5 transition-colors hover:border-electric-500/40">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-electric-500/15 text-electric-400 ring-1 ring-inset ring-electric-500/25">
              <category.icon className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">{t(category.title)}</h2>
            <p className="mt-2 min-h-10 text-sm leading-relaxed text-navy-200">{t(category.description)}</p>
            <button type="button" onClick={() => chooseCategory(category.slug)} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-electric-400 hover:text-electric-300">
              {t('categoriesCta')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </button>
          </article>
        ))}
      </div>
      {filtered.length === 0 && <div className="mt-8"><EmptyState title={t('findEmptyTitle')} description={t('findEmptyDescription')} action={<button type="button" onClick={() => { setQuery(''); setParams({}); }} className="rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white">{t('findAllCategories')}</button>} /></div>}
      <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-navy-300">{t('findDirectoryNote')}</p>
      <div className="mt-8 text-center"><Link to="/" className="text-sm font-semibold text-electric-400 hover:text-electric-300">← AutoSkill Market</Link></div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, CarFront, House, HardHat, Factory, Sparkles, MonitorCog, Truck, MapPin, Star } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { LoadingState } from '../components/ui/LoadingState';
import { supabase } from '../lib/supabase';

const categories: { slug: string; title: TranslationKey; description: TranslationKey; icon: typeof CarFront }[] = [
  { slug: 'automotive', title: 'categoryAutomotive', description: 'categoryAutomotiveDescription', icon: CarFront },
  { slug: 'home', title: 'categoryHome', description: 'categoryHomeDescription', icon: House },
  { slug: 'construction', title: 'categoryConstruction', description: 'categoryConstructionDescription', icon: HardHat },
  { slug: 'industrial', title: 'categoryIndustrial', description: 'categoryIndustrialDescription', icon: Factory },
  { slug: 'cleaning', title: 'categoryCleaning', description: 'categoryCleaningDescription', icon: Sparkles },
  { slug: 'it-electronics', title: 'categoryIT', description: 'categoryITDescription', icon: MonitorCog },
  { slug: 'transport', title: 'categoryTransport', description: 'categoryTransportDescription', icon: Truck },
];

interface ServiceListing { id: string; full_name: string | null; headline: string | null; city: string | null; country: string | null; average_rating: number | null; review_count: number | null; is_available: boolean | null; service_title: string | null; starting_price: number | null; service_currency: string | null; category_slug: string | null; avatar_url: string | null; }
type LoadState = 'loading' | 'ready' | 'error' | 'unconfigured';

export function FindServicesPage() {
  const { t, dir, lang } = useLanguage();
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(initialQuery);
  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [status, setStatus] = useState<LoadState>('loading');
  const [retry, setRetry] = useState(0);
  const ar = lang === 'ar';

  useEffect(() => {
    let active = true;
    if (!supabase) { setStatus('unconfigured'); return; }
    setStatus('loading');
    supabase.from('marketplace_technicians')
      .select('id, full_name, headline, city, country, average_rating, review_count, is_available, service_title, starting_price, service_currency, category_slug, avatar_url')
      .order('average_rating', { ascending: false, nullsFirst: false })
      .limit(100)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) { setStatus('error'); return; }
        setListings((data ?? []) as ServiceListing[]);
        setStatus('ready');
      });
    return () => { active = false; };
  }, [retry]);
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

  const filteredListings = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return listings.filter((item) => {
      const matchesCategory = !selected || (selected === 'automotive'
        ? item.category_slug?.startsWith('auto-')
        : item.category_slug === selected);
      const searchable = [item.service_title, item.full_name, item.headline, item.city, item.country].filter(Boolean).join(' ').toLocaleLowerCase();
      return matchesCategory && (!term || searchable.includes(term));
    });
  }, [listings, query, selected]);

  const labels = ar
    ? { services: 'الخدمات المنشورة', professionals: 'مقدمو الخدمات', available: 'متاح', unavailable: 'غير متاح حاليًا', reviews: 'تقييم', from: 'يبدأ من', request: 'إنشاء حساب للمتابعة', noServices: 'لا توجد خدمات منشورة تطابق بحثك', noServicesText: 'جرّب تغيير كلمات البحث أو اختيار فئة أخرى.', directoryError: 'تعذر تحميل دليل الخدمات', directoryErrorText: 'حدثت مشكلة أثناء تحميل الخدمات. يرجى المحاولة مرة أخرى.' }
    : { services: 'Published services', professionals: 'Service professionals', available: 'Available', unavailable: 'Currently unavailable', reviews: 'reviews', from: 'Starting at', request: 'Create an account to continue', noServices: 'No published services match your search', noServicesText: 'Try changing your search terms or choosing another category.', directoryError: 'Could not load the service directory', directoryErrorText: 'There was a problem loading services. Please try again.' };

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
            <Link to={`/categories/${category.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-electric-400 hover:text-electric-300">
              {t('categoriesCta')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </article>
        ))}
      </div>
      {filtered.length === 0 && <div className="mt-8"><EmptyState title={t('findEmptyTitle')} description={t('findEmptyDescription')} action={<button type="button" onClick={() => { setQuery(''); setParams({}); }} className="rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white">{t('findAllCategories')}</button>} /></div>}
      <section className="mt-12" aria-labelledby="service-results-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="service-results-heading" className="text-xl font-bold text-white">{labels.services}</h2><p className="mt-1 text-sm text-navy-200">{labels.professionals}</p></div>
          {status === 'ready' && <span className="text-xs text-navy-300">{filteredListings.length} {ar ? 'خدمة' : filteredListings.length === 1 ? 'listing' : 'listings'}</span>}
        </div>
        <div className="mt-5">
          {status === 'loading' && <LoadingState label={ar ? 'جارٍ تحميل الخدمات...' : 'Loading published services...'} />}
          {status === 'error' && <ErrorState title={labels.directoryError} message={labels.directoryErrorText} onRetry={() => setRetry((value) => value + 1)} />}
          {status === 'unconfigured' && <EmptyState title={labels.directoryError} description={labels.directoryErrorText} />}
          {status === 'ready' && filteredListings.length === 0 && <EmptyState title={labels.noServices} description={labels.noServicesText} />}
          {status === 'ready' && filteredListings.length > 0 && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((item) => <article key={item.id + item.service_title} className="flex flex-col rounded-2xl border border-white/10 bg-navy-900/70 p-5 transition-colors hover:border-electric-500/40">
              <div className="flex items-start gap-3">
                {item.avatar_url ? <img src={item.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-electric-500/30" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-electric-500/15 text-sm font-bold text-electric-300">{(item.full_name ?? 'P').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>}
                <div className="min-w-0 flex-1"><h3 className="truncate text-base font-semibold text-white">{item.service_title || (ar ? 'خدمة مهنية' : 'Professional service')}</h3><p className="mt-1 truncate text-sm text-navy-200">{item.full_name || (ar ? 'مقدم خدمة' : 'Service professional')}</p>{item.headline && <p className="mt-1 line-clamp-2 text-xs leading-5 text-navy-300">{item.headline}</p>}</div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-navy-200">
                {(item.city || item.country) && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{[item.city, item.country].filter(Boolean).join(', ')}</span>}
                {item.average_rating !== null && <span className="inline-flex items-center gap-1 text-amber-300"><Star className="h-3.5 w-3.5 fill-current" aria-hidden />{Number(item.average_rating).toFixed(1)} ({item.review_count ?? 0} {labels.reviews})</span>}
              </div>
              <div className="mt-auto mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                <div>{item.starting_price !== null && <><p className="text-xs text-navy-300">{labels.from}</p><p className="mt-1 text-lg font-bold text-white">{Number(item.starting_price).toLocaleString()} {item.service_currency?.trim()}</p></>}<p className={item.is_available ? 'mt-1 text-xs text-emerald-300' : 'mt-1 text-xs text-navy-300'}>{item.is_available ? labels.available : labels.unavailable}</p></div>
                <Link to="/register" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-electric-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-electric-600">{labels.request}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden /></Link>
              </div>
            </article>)}
          </div>}
        </div>
      </section>

      <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-navy-300">{t('findDirectoryNote')}</p>
      <div className="mt-8 text-center"><Link to="/" className="text-sm font-semibold text-electric-400 hover:text-electric-300">← AutoSkill Market</Link></div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, Search, Star } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { TranslationKey } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { LoadingState } from '../components/ui/LoadingState';

const categories: { slug: string; title: TranslationKey; description: TranslationKey }[] = [
  { slug: 'automotive', title: 'categoryAutomotive', description: 'categoryAutomotiveDescription' },
  { slug: 'home', title: 'categoryHome', description: 'categoryHomeDescription' },
  { slug: 'construction', title: 'categoryConstruction', description: 'categoryConstructionDescription' },
  { slug: 'industrial', title: 'categoryIndustrial', description: 'categoryIndustrialDescription' },
  { slug: 'cleaning', title: 'categoryCleaning', description: 'categoryCleaningDescription' },
  { slug: 'it-electronics', title: 'categoryIT', description: 'categoryITDescription' },
  { slug: 'transport', title: 'categoryTransport', description: 'categoryTransportDescription' },
];

interface ServiceListing {
  id: string;
  full_name: string | null;
  headline: string | null;
  city: string | null;
  country: string | null;
  years_experience: number | null;
  average_rating: number | null;
  review_count: number | null;
  is_available: boolean | null;
  service_title: string | null;
  starting_price: number | null;
  service_currency: string | null;
  category_slug: string | null;
  avatar_url: string | null;
}

type LoadState = 'loading' | 'ready' | 'error' | 'unconfigured';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, dir, lang } = useLanguage();
  const category = categories.find((item) => item.slug === slug);
  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [status, setStatus] = useState<LoadState>('loading');
  const [search, setSearch] = useState('');
  const [retry, setRetry] = useState(0);
  const ar = lang === 'ar';

  useEffect(() => {
    let active = true;
    if (!category) return;
    if (!supabase) {
      setStatus('unconfigured');
      return;
    }

    setStatus('loading');
    let request = supabase
      .from('marketplace_technicians')
      .select('id, full_name, headline, city, country, years_experience, average_rating, review_count, is_available, service_title, starting_price, service_currency, category_slug, avatar_url');

    if (category.slug === 'automotive') {
      request = request.ilike('category_slug', 'auto-%');
    } else {
      request = request.eq('category_slug', category.slug);
    }

    request.order('average_rating', { ascending: false, nullsFirst: false }).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setStatus('error');
        return;
      }
      setListings((data ?? []) as ServiceListing[]);
      setStatus('ready');
    });

    return () => { active = false; };
  }, [category, retry]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return listings;
    return listings.filter((item) =>
      [item.service_title, item.full_name, item.headline, item.city, item.country]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase().includes(term)),
    );
  }, [listings, search]);

  if (!category) return <Navigate to="/find" replace />;

  const labels = ar
    ? { back: 'جميع الفئات', search: 'ابحث عن خدمة أو مقدم خدمة', available: 'متاح', unavailable: 'غير متاح حاليًا', experience: 'سنوات خبرة', reviews: 'تقييم', from: 'يبدأ من', request: 'إنشاء حساب للمتابعة', empty: 'لا توجد خدمات منشورة في هذه الفئة بعد', emptyText: 'ستظهر هنا الخدمات الحقيقية التي ينشرها مقدمو الخدمات بعد تفعيلها.', setup: 'دليل الخدمات غير متصل', setupText: 'تعذر الاتصال بدليل الخدمات. تحقق من إعداد الاتصال ثم حاول مرة أخرى.', noResults: 'لم نعثر على خدمات تطابق بحثك.' }
    : { back: 'All categories', search: 'Search services or professionals', available: 'Available', unavailable: 'Currently unavailable', experience: 'years experience', reviews: 'reviews', from: 'Starting at', request: 'Create an account to continue', empty: 'No published services in this category yet', emptyText: 'Real services published by professionals will appear here when they are available.', setup: 'Service directory is not connected', setupText: 'We could not connect to the service directory. Check the connection settings and try again.', noResults: 'No services match your search.' };

  return (
    <main dir={dir} className="mx-auto min-h-[65vh] max-w-7.5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link to="/find" className="inline-flex items-center gap-2 text-sm font-semibold text-electric-400 hover:text-electric-300">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        {labels.back}
      </Link>

      <section className="mx-auto mt-8 max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-electric-400">AutoSkill Market</p>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">{t(category.title)}</h1>
        <p className="mt-3 text-sm leading-relaxed text-navy-200 sm:text-base">{t(category.description)}</p>
      </section>

      <div className="mx-auto mt-8 max-w-2xl">
        <label className="relative block">
          <span className="sr-only">{labels.search}</span>
          <Search className="absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-300" aria-hidden />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={labels.search} className="h-12 w-full rounded-xl border border-white/10 bg-navy-900 px-12 text-white outline-none focus:border-electric-500 focus:ring-2 focus:ring-electric-500/30" />
        </label>
      </div>

      <section className="mt-8" aria-live="polite">
        {status === 'loading' && <LoadingState label={ar ? 'جارٍ تحميل الخدمات...' : 'Loading services...'} />}
        {status === 'error' && <ErrorState title={labels.setup} message={labels.setupText} onRetry={() => setRetry((value) => value + 1)} />}
        {status === 'unconfigured' && <EmptyState title={labels.setup} description={labels.setupText} />}
        {status === 'ready' && filtered.length === 0 && (
          <EmptyState title={search ? labels.noResults : labels.empty} description={search ? (ar ? 'جرّب كلمات بحث أخرى.' : 'Try another search term.') : labels.emptyText} />
        )}
        {status === 'ready' && filtered.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <article key={item.id} className="flex flex-col rounded-2xl border border-white/10 bg-navy-900/70 p-5 transition-colors hover:border-electric-500/40">
                <div className="flex items-start gap-3">
                  {item.avatar_url ? (
                    <img src={item.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-electric-500/30" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-electric-500/15 text-sm font-bold text-electric-300 ring-2 ring-electric-500/30">
                      {(item.full_name ?? 'P').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-white">{item.service_title || (ar ? 'خدمة مهنية' : 'Professional service')}</h2>
                    <p className="mt-1 truncate text-sm text-navy-200">{item.full_name || (ar ? 'مقدم خدمة' : 'Service professional')}</p>
                    {item.headline && <p className="mt-1 line-clamp-2 text-xs leading-5 text-navy-300">{item.headline}</p>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-navy-200">
                  {(item.city || item.country) && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{[item.city, item.country].filter(Boolean).join(', ')}</span>}
                  {item.average_rating !== null && <span className="inline-flex items-center gap-1 text-amber-300"><Star className="h-3.5 w-3.5 fill-current" aria-hidden />{Number(item.average_rating).toFixed(1)} ({item.review_count ?? 0} {labels.reviews})</span>}
                  {item.years_experience !== null && <span>{item.years_experience} {labels.experience}</span>}
                </div>

                <div className="mt-auto mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                  <div>
                    {item.starting_price !== null && <><p className="text-xs text-navy-300">{labels.from}</p><p className="mt-1 text-lg font-bold text-white">{Number(item.starting_price).toLocaleString()} {item.service_currency?.trim()}</p></>}
                    <p className={`mt-1 text-xs ${item.is_available ? 'text-emerald-300' : 'text-navy-300'}`}>{item.is_available ? labels.available : labels.unavailable}</p>
                  </div>
                  <Link to="/register" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-electric-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-electric-600">
                    {labels.request}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BriefcaseBusiness, ClipboardList, RefreshCw, Star, Tags, UsersRound } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface Metrics {
  technicians: number;
  activeServices: number;
  bookings: number;
  reviews: number;
  categories: number;
}

const emptyMetrics: Metrics = { technicians: 0, activeServices: 0, bookings: 0, reviews: 0, categories: 0 };

export function AdminReportsPage() {
  const { t, dir, lang } = useLanguage();
  const [metrics, setMetrics] = useState<Metrics>(emptyMetrics);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ar = lang === 'ar';

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    if (!supabase) { setFailed(true); setLoading(false); return; }
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { setFailed(true); setLoading(false); return; }

    const results = await Promise.all([
      supabase.from('technician_profiles').select('user_id', { count: 'exact', head: true }),
      supabase.from('technician_services').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('bookings').select('id', { count: 'exact', head: true }),
      supabase.from('reviews').select('id', { count: 'exact', head: true }),
      supabase.from('service_categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ]);
    if (results.some((result) => result.error)) { setFailed(true); setLoading(false); return; }
    setMetrics({
      technicians: results[0].count ?? 0,
      activeServices: results[1].count ?? 0,
      bookings: results[2].count ?? 0,
      reviews: results[3].count ?? 0,
      categories: results[4].count ?? 0,
    });
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load, attempt]);

  const cards = [
    { label: ar ? 'مقدمو الخدمات' : 'Technician profiles', value: metrics.technicians, icon: UsersRound },
    { label: ar ? 'الخدمات النشطة' : 'Active services', value: metrics.activeServices, icon: BriefcaseBusiness },
    { label: ar ? 'إجمالي الحجوزات' : 'Total bookings', value: metrics.bookings, icon: ClipboardList },
    { label: ar ? 'التقييمات' : 'Reviews', value: metrics.reviews, icon: Star },
    { label: ar ? 'فئات الخدمات النشطة' : 'Active categories', value: metrics.categories, icon: Tags },
  ];

  return (
    <main dir={dir} className="mx-auto max-w-5xl space-y-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{ar ? 'تقارير المنصة' : 'Marketplace reports'}</h1>
            <p className="mt-2 text-sm text-navy-300">{ar ? 'ملخص مباشر للأرقام المتاحة في قاعدة بيانات المنصة.' : 'A live summary of records currently available in the marketplace database.'}</p>
          </div>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 hover:border-electric-400 disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
            {t('retry')}
          </button>
        </div>
      </header>

      {loading ? (
        <div role="status" className="rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200">{ar ? 'جارٍ تحميل التقارير…' : 'Loading live reports…'}</div>
      ) : failed ? (
        <div role="alert" className="rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <div className="flex items-start gap-3"><AlertCircle className="mt-0.5 h-5 w-5 text-danger-400" aria-hidden /><div><h2 className="font-semibold text-white">{ar ? 'تعذر تحميل التقارير' : 'Reports could not be loaded'}</h2><p className="mt-1 text-sm text-navy-200">{ar ? 'تحقق من صلاحيات المشرف والاتصال ثم حاول مرة أخرى.' : 'Check administrator access and the connection, then try again.'}</p></div></div>
        </div>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-live="polite">
          {cards.map((card) => (
            <article key={card.label} className="rounded-xl border border-white/10 bg-navy-900/60 p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-electric-500/15 text-electric-300"><card.icon className="h-5 w-5" aria-hidden /></span>
              <p className="mt-4 text-2xl font-bold tabular-nums text-white">{card.value.toLocaleString(ar ? 'ar' : 'en')}</p>
              <h2 className="mt-1 text-sm text-navy-300">{card.label}</h2>
            </article>
          ))}
        </section>
      )}
      <p className="text-xs leading-relaxed text-navy-400">{ar ? 'هذه أعداد إجمالية للعرض فقط. لا يتم عرض بيانات شخصية أو مستندات التحقق أو معلومات الدفع.' : 'Aggregate, read-only counts only. Personal account details, verification documents and payment information are not displayed.'}</p>
    </main>
  );
}

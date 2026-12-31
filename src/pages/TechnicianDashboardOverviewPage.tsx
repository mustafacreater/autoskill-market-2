import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BriefcaseBusiness, CheckCircle2, Clock3, LoaderCircle, RefreshCw, ShieldCheck, UserRound, Wrench } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface TechnicianSummary {
  headline: string | null;
  years_experience: number | null;
  verification: string;
  is_available: boolean;
  average_rating: number | null;
  review_count: number;
}

interface TechnicianCounts {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
}

const emptyCounts: TechnicianCounts = { total: 0, pending: 0, inProgress: 0, completed: 0 };

export function TechnicianDashboardOverviewPage() {
  const { t, dir } = useLanguage();
  const [profile, setProfile] = useState<TechnicianSummary | null>(null);
  const [counts, setCounts] = useState<TechnicianCounts>(emptyCounts);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) {
      setFailed(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setFailed(false);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setFailed(true);
      setLoading(false);
      return;
    }

    const userId = authData.user.id;
    const [profileResult, totalResult, pendingResult, progressResult, completedResult] = await Promise.all([
      supabase
        .from('technician_profiles')
        .select('headline, years_experience, verification, is_available, average_rating, review_count')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('technician_id', userId),
      supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('technician_id', userId).eq('status', 'pending'),
      supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('technician_id', userId).eq('status', 'in_progress'),
      supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('technician_id', userId).eq('status', 'completed'),
    ]);

    if (profileResult.error || totalResult.error || pendingResult.error || progressResult.error || completedResult.error) {
      setFailed(true);
      setLoading(false);
      return;
    }

    setProfile(profileResult.data as TechnicianSummary | null);
    setCounts({
      total: totalResult.count ?? 0,
      pending: pendingResult.count ?? 0,
      inProgress: progressResult.count ?? 0,
      completed: completedResult.count ?? 0,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load, attempt]);

  const retry = () => setAttempt((value) => value + 1);

  const verificationLabel = (value: string) => {
    if (value === 'verified') return t('techVerificationVerified');
    if (value === 'pending') return t('techVerificationPending');
    if (value === 'rejected') return t('techVerificationRejected');
    return t('techVerificationNotSubmitted');
  };

  const stats = [
    { label: t('techJobsTotal'), value: counts.total, icon: BriefcaseBusiness },
    { label: t('techJobsPending'), value: counts.pending, icon: Clock3 },
    { label: t('techJobsInProgress'), value: counts.inProgress, icon: Wrench },
    { label: t('techJobsCompleted'), value: counts.completed, icon: CheckCircle2 },
  ];

  return (
    <div dir={dir} className="space-y-7">
      <section className="relative overflow-hidden rounded-2xl border border-electric-500/20 bg-gradient-to-br from-navy-900 via-navy-900 to-electric-950/50 p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -end-12 -top-16 h-48 w-48 rounded-full bg-electric-500/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric-400">{t('dashboardEyebrow')}</p>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t('dashTechnicianTitle')}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-100 sm:text-base">{t('techDashboardIntro')}</p>
        </div>
      </section>

      {loading ? (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200" role="status">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />
          {t('techDashboardLoading')}
        </div>
      ) : failed ? (
        <div role="alert" className="flex flex-col gap-4 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
            <div>
              <h2 className="font-semibold text-white">{t('techDashboardErrorTitle')}</h2>
              <p className="mt-1 text-sm text-navy-200">{t('techDashboardErrorDescription')}</p>
            </div>
          </div>
          <button type="button" onClick={retry} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">
            <RefreshCw className="h-4 w-4" aria-hidden />
            {t('retry')}
          </button>
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-white/10 bg-navy-900/60 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-electric-500/15 text-electric-300">
                  <UserRound className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h2 className="font-semibold text-white">{t('techProfileSummary')}</h2>
                  <p className="mt-1 text-sm text-navy-300">{profile?.headline?.trim() || t('techProfileNotSet')}</p>
                </div>
              </div>
              <Link to="/dashboard/technician/profile" className="text-sm font-semibold text-electric-400 hover:text-electric-300">{t('customerViewProfile')}</Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-navy-950/60 p-4">
                <p className="text-xs text-navy-300">{t('techVerificationLabel')}</p>
                <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-electric-400" aria-hidden />
                  {profile ? verificationLabel(profile.verification) : t('techVerificationNotSubmitted')}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/60 p-4">
                <p className="text-xs text-navy-300">{t('techAvailabilityLabel')}</p>
                <p className="mt-2 text-sm font-semibold text-white">{profile?.is_available ? t('techAvailable') : t('techUnavailable')}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/60 p-4">
                <p className="text-xs text-navy-300">{t('techExperienceLabel')}</p>
                <p className="mt-2 text-sm font-semibold text-white">{profile?.years_experience ?? 0} {t('techYears')}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/60 p-4">
                <p className="text-xs text-navy-300">{t('techRatingLabel')}</p>
                <p className="mt-2 text-sm font-semibold text-white">{profile?.average_rating == null ? t('profileNotProvided') : profile.average_rating.toFixed(1)} <span className="font-normal text-navy-300">({profile?.review_count ?? 0} {t('reviews')})</span></p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-navy-300">{t('techDashboardReadOnlyNote')}</p>
          </section>

          <section>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-white">{t('techJobsOverview')}</h2>
              <p className="mt-1 text-sm text-navy-300">{t('techJobsOverviewDescription')}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/10 bg-navy-900/60 p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-electric-500/15 text-electric-300">
                    <stat.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-4 text-2xl font-bold tabular-nums text-white">{stat.value}</p>
                  <p className="mt-1 text-sm text-navy-300">{stat.label}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-5">
            <div>
              <h2 className="font-semibold text-white">{t('techJobsOpenTitle')}</h2>
              <p className="mt-1 text-sm text-navy-300">{t('techJobsOpenDescription')}</p>
            </div>
            <Link to="/dashboard/technician/jobs" className="inline-flex min-h-10 items-center justify-center rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">{t('navJobs')}</Link>
          </section>
        </>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Clock3, MapPin, RefreshCw } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

type BookingStatus = 'pending' | 'accepted' | 'declined' | 'in_progress' | 'completed' | 'cancelled';

interface TechnicianJob {
  id: string;
  description: string;
  scheduled_at: string | null;
  city: string | null;
  country: string | null;
  currency: string;
  service_amount: number | string;
  status: BookingStatus;
  created_at: string;
}

const statusStyles: Record<BookingStatus, string> = {
  pending: 'bg-warning-500/10 text-warning-300 ring-warning-500/25',
  accepted: 'bg-electric-500/10 text-electric-300 ring-electric-500/25',
  declined: 'bg-danger-500/10 text-danger-300 ring-danger-500/25',
  in_progress: 'bg-electric-500/10 text-electric-300 ring-electric-500/25',
  completed: 'bg-success-500/10 text-success-300 ring-success-500/25',
  cancelled: 'bg-white/5 text-navy-200 ring-white/10',
};

export function TechnicianJobsPage() {
  const { t, dir, lang } = useLanguage();
  const [jobs, setJobs] = useState<TechnicianJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Keep booking mutations disabled until the matching database migration has been tested and approved.
  const bookingActionsEnabled = import.meta.env.VITE_ENABLE_TECHNICIAN_BOOKING_ACTIONS === 'true';

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    if (!supabase) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('bookings')
      .select('id, description, scheduled_at, city, country, currency, service_amount, status, created_at')
      .eq('technician_id', authData.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      setFailed(true);
      setLoading(false);
      return;
    }
    setJobs((data ?? []) as TechnicianJob[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadJobs(); }, [loadJobs]);

  const updateJobStatus = async (job: TechnicianJob, nextStatus: BookingStatus) => {
    if (!supabase || updatingJobId) return;
    setUpdatingJobId(job.id);
    setActionError(null);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        setActionError('error');
        return;
      }
      const { data, error } = await supabase
        .from('bookings')
        .update({ status: nextStatus })
        .eq('id', job.id)
        .eq('technician_id', authData.user.id)
        .eq('status', job.status)
        .select('id, status')
        .maybeSingle();
      if (error) {
        setActionError('error');
      } else if (!data) {
        setActionError('conflict');
        await loadJobs();
      } else {
        setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: data.status as BookingStatus } : item));
      }
    } catch {
      setActionError('error');
    } finally {
      setUpdatingJobId(null);
    }
  };

  const statusLabel = (status: BookingStatus) => {
    const labels: Record<BookingStatus, string> = {
      pending: t('bookingStatusPending'),
      accepted: t('bookingStatusAccepted'),
      declined: t('bookingStatusDeclined'),
      in_progress: t('bookingStatusInProgress'),
      completed: t('bookingStatusCompleted'),
      cancelled: t('bookingStatusCancelled'),
    };
    return labels[status] ?? status;
  };

  const formatDate = (value: string | null) => {
    if (!value) return t('bookingNotScheduled');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('bookingNotScheduled');
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };

  const formatAmount = (amount: number | string, currency: string) => {
    const value = Number(amount);
    return Number.isFinite(value) ? `${value.toFixed(2)} ${currency.trim()}` : t('profileNotProvided');
  };

  return (
    <div dir={dir} className="mx-auto max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t('sectionJobs')}</h1>
          <p className="mt-2 text-sm text-navy-300">{t('techJobsPageIntro')}</p>
        </div>
        <button type="button" onClick={() => void loadJobs()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          {t('retry')}
        </button>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200" role="status">
          <Clock3 className="h-5 w-5 animate-pulse text-electric-400" aria-hidden />
          {t('techJobsLoading')}
        </div>
      ) : failed ? (
        <div role="alert" className="mt-8 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
            <div><h2 className="font-semibold text-white">{t('techJobsErrorTitle')}</h2><p className="mt-1 text-sm text-navy-200">{t('techJobsErrorDescription')}</p></div>
          </div>
          <button type="button" onClick={() => void loadJobs()} className="mt-4 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">{t('retry')}</button>
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20"><CalendarClock className="h-7 w-7" aria-hidden /></span>
          <h2 className="mt-5 text-lg font-semibold text-white">{t('techJobsEmptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('techJobsEmptyDescription')}</p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <p className="text-xs text-navy-400">{t('techJobsRecentNote')}</p>
          {actionError && <p role="alert" className="rounded-lg border border-danger-500/25 bg-danger-500/5 p-3 text-sm text-danger-300">{t(actionError === 'conflict' ? 'techJobActionConflict' : 'techJobActionError')}</p>}
          {jobs.map((job) => (
            <article key={job.id} className="rounded-2xl border border-white/10 bg-navy-900/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><p className="text-xs font-medium text-navy-400">{t('customerBookingReference')} · {job.id.slice(0, 8).toUpperCase()}</p><h2 className="mt-2 break-words text-base font-semibold text-white">{job.description}</h2></div>
                <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[job.status] ?? statusStyles.pending}`}>{statusLabel(job.status)}</span>
              </div>
              <div className="mt-5 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5 text-sm"><CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden /><div><p className="text-xs text-navy-400">{t('customerBookingSchedule')}</p><p className="mt-1 text-navy-100">{formatDate(job.scheduled_at)}</p></div></div>
                <div className="flex items-start gap-2.5 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden /><div><p className="text-xs text-navy-400">{t('profileLocation')}</p><p className="mt-1 text-navy-100">{[job.city, job.country].filter(Boolean).join(', ') || t('profileNotProvided')}</p></div></div>
                <div className="flex items-start gap-2.5 text-sm"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden /><div><p className="text-xs text-navy-400">{t('customerBookingAmount')}</p><p className="mt-1 text-navy-100">{formatAmount(job.service_amount, job.currency)}</p></div></div>
              </div>
              {bookingActionsEnabled && job.status !== 'declined' && job.status !== 'completed' && job.status !== 'cancelled' && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  {job.status === 'pending' && <>
                    <button type="button" disabled={updatingJobId !== null} onClick={() => void updateJobStatus(job, 'accepted')} className="min-h-10 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50">{t('techJobAccept')}</button>
                    <button type="button" disabled={updatingJobId !== null} onClick={() => void updateJobStatus(job, 'declined')} className="min-h-10 rounded-lg border border-danger-500/40 px-4 py-2 text-sm font-semibold text-danger-300 hover:bg-danger-500/10 disabled:opacity-50">{t('techJobDecline')}</button>
                  </>}
                  {job.status === 'accepted' && <button type="button" disabled={updatingJobId !== null} onClick={() => void updateJobStatus(job, 'in_progress')} className="min-h-10 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50">{t('techJobStart')}</button>}
                  {job.status === 'in_progress' && <button type="button" disabled={updatingJobId !== null} onClick={() => void updateJobStatus(job, 'completed')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-success-600 px-4 py-2 text-sm font-semibold text-white hover:bg-success-500 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" aria-hidden />{t('techJobComplete')}</button>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <p className="mt-6 text-xs leading-relaxed text-navy-400">{t('techJobsReadOnlyNote')}</p>
    </div>
  );
}

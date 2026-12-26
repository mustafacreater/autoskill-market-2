import { Link } from 'react-router-dom';
import { CalendarClock, LogIn } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';
import type { TranslationKey } from '../../lib/i18n';
import { useUpcomingBookings } from '../../lib/useUpcomingBookings';
import type { BookingStatus } from '../../lib/useUpcomingBookings';
import type { Session } from '@supabase/supabase-js';
import { LoadingState } from '../ui/LoadingState';
import { ErrorState } from '../ui/ErrorState';
import { EmptyState } from '../ui/EmptyState';
import { Badge } from '../ui/Badge';

function statusLabelKey(status: BookingStatus): TranslationKey {
  const map: Record<BookingStatus, TranslationKey> = {
    pending: 'statusPending',
    confirmed: 'statusConfirmed',
    in_progress: 'statusInProgress',
    completed: 'statusCompleted',
    cancelled: 'statusCancelled',
  };
  return map[status];
}

const statusTone: Record<BookingStatus, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  pending: 'warning',
  confirmed: 'info',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'error',
};

function formatDateTime(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

interface UpcomingBookingsProps {
  session: Session | null;
  sessionLoading: boolean;
}

export function UpcomingBookings({ session, sessionLoading }: UpcomingBookingsProps) {
  const { t, lang } = useLanguage();
  const { bookings, status, reload } = useUpcomingBookings(session, sessionLoading);

  return (
    <section className="mx-auto w-full max-w-7.5xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="bookings-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="bookings-heading" className="text-2xl font-bold text-white sm:text-3xl">
            {t('bookingsTitle')}
          </h2>
          <p className="mt-2 text-sm text-navy-200 sm:text-base">{t('bookingsSubtitle')}</p>
        </div>
      </div>

      <div className="mt-8">
        {sessionLoading || status === 'loading' ? (
          <LoadingState label={t('loadingBookings')} />
        ) : !session ? (
          <EmptyState
            title={t('bookingsSignedOutTitle')}
            description={t('bookingsSignedOutDescription')}
            action={
              <Link
                to="/dashboard/customer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-electric-500 px-5 text-sm font-semibold text-white shadow-sm shadow-electric-900/40 transition-colors hover:bg-electric-600"
              >
                <LogIn className="h-4 w-4" aria-hidden />
                {t('bookingsOpenDashboard')}
              </Link>
            }
          />
        ) : status === 'error' ? (
          <ErrorState
            title={t('bookingsErrorTitle')}
            message={t('bookingsErrorMessage')}
            onRetry={reload}
          />
        ) : bookings.length === 0 ? (
          <EmptyState title={t('bookingsEmptyTitle')} description={t('bookingsEmptyDescription')} />
        ) : (
          <ul className="space-y-3">
            {bookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-col gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-4 transition-colors hover:border-electric-500/40 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-electric-500/15 ring-1 ring-inset ring-electric-500/30">
                    <CalendarClock className="h-5 w-5 text-electric-400" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white sm:text-base">
                      {booking.service_type}
                    </p>
                    <p className="mt-0.5 text-sm text-navy-200">
                      {formatDateTime(booking.scheduled_at, lang)}
                      {booking.technician && ` · ${booking.technician.full_name}`}
                    </p>
                  </div>
                </div>
                <Badge tone={statusTone[booking.status]}>{t(statusLabelKey(booking.status))}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

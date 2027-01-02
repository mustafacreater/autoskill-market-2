import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CalendarClock, CheckCircle2, Clock3, CreditCard, MapPin, RefreshCw, Star } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

type BookingStatus = 'pending' | 'accepted' | 'declined' | 'in_progress' | 'completed' | 'cancelled';
type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refunded' | 'failed';

interface CustomerBooking {
  id: string;
  description: string;
  scheduled_at: string | null;
  city: string | null;
  country: string | null;
  currency: string;
  service_amount: number | string;
  status: BookingStatus;
  payment_status: PaymentStatus;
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

export function CustomerBookingsPage() {
  const { t, dir, lang } = useLanguage();
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reviewedBookingIds, setReviewedBookingIds] = useState<string[]>([]);
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});
  const [submittingReviewId, setSubmittingReviewId] = useState<string | null>(null);
  const [reviewMessages, setReviewMessages] = useState<Record<string, 'success' | 'error'>>({});

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    if (!supabase) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('bookings')
      .select('id, description, scheduled_at, city, country, currency, service_amount, status, payment_status, created_at')
      .eq('customer_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      setFailed(true);
      setLoading(false);
      return;
    }
    const { data: reviewRows, error: reviewError } = await supabase
      .from('reviews')
      .select('booking_id')
      .eq('customer_id', userData.user.id);
    if (reviewError) {
      setFailed(true);
      setLoading(false);
      return;
    }
    setBookings((data ?? []) as CustomerBooking[]);
    setReviewedBookingIds((reviewRows ?? []).map((review) => review.booking_id as string));
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const submitReview = async (bookingId: string) => {
    if (!supabase || submittingReviewId) return;
    const rating = reviewRatings[bookingId] ?? 5;
    const comment = (reviewComments[bookingId] ?? '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setReviewMessages((current) => ({ ...current, [bookingId]: 'error' }));
      return;
    }
    setSubmittingReviewId(bookingId);
    setReviewMessages((current) => {
      const next = { ...current };
      delete next[bookingId];
      return next;
    });
    try {
      const { error } = await supabase.rpc('add_booking_review', {
        p_booking_id: bookingId,
        p_rating: rating,
        p_comment: comment,
      });
      if (error) {
        // The unique booking_id constraint is the server-side protection against duplicate reviews.
        // If another tab/device submitted first, refresh the server-backed review state.
        if (error.code === '23505') {
          await loadBookings();
        } else {
          setReviewMessages((current) => ({ ...current, [bookingId]: 'error' }));
        }
      } else {
        setReviewedBookingIds((current) => current.includes(bookingId) ? current : [...current, bookingId]);
        setReviewMessages((current) => ({ ...current, [bookingId]: 'success' }));
      }
    } catch {
      // Network/runtime failures must not leave the submit control permanently busy.
      setReviewMessages((current) => ({ ...current, [bookingId]: 'error' }));
    } finally {
      setSubmittingReviewId(null);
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

  const paymentLabel = (status: PaymentStatus) => {
    const labels: Record<PaymentStatus, string> = {
      unpaid: t('bookingPaymentUnpaid'),
      pending: t('bookingPaymentPending'),
      paid: t('bookingPaymentPaid'),
      refunded: t('bookingPaymentRefunded'),
      failed: t('bookingPaymentFailed'),
    };
    return labels[status] ?? status;
  };

  const formatDate = (value: string | null) => {
    if (!value) return t('bookingNotScheduled');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('bookingNotScheduled');
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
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
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t('sectionBookings')}</h1>
          <p className="mt-2 text-sm text-navy-300">{t('customerBookingsIntro')}</p>
        </div>
        <button type="button" onClick={() => void loadBookings()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          {t('retry')}
        </button>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200" role="status">
          <Clock3 className="h-5 w-5 animate-pulse text-electric-400" aria-hidden />
          {t('loadingBookings')}
        </div>
      ) : failed ? (
        <div role="alert" className="mt-8 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
            <div>
              <h2 className="font-semibold text-white">{t('bookingsErrorTitle')}</h2>
              <p className="mt-1 text-sm text-navy-200">{t('bookingsErrorMessage')}</p>
            </div>
          </div>
          <button type="button" onClick={() => void loadBookings()} className="mt-4 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">{t('retry')}</button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20">
            <CalendarClock className="h-7 w-7" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-white">{t('bookingsEmptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('bookingsEmptyDescription')}</p>
          <Link to="/find" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-electric-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-electric-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-electric-300">{t('customerBrowseServices')}</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <p className="text-xs text-navy-400">{t('customerBookingsRecentNote')}</p>
          {bookings.map((booking) => (
            <article key={booking.id} className="rounded-2xl border border-white/10 bg-navy-900/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-navy-400">{t('customerBookingReference')} · {booking.id.slice(0, 8).toUpperCase()}</p>
                  <h2 className="mt-2 break-words text-base font-semibold text-white">{booking.description}</h2>
                </div>
                <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[booking.status] ?? statusStyles.pending}`}>
                  {statusLabel(booking.status)}
                </span>
              </div>
              <div className="mt-5 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 text-sm">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden />
                  <div><p className="text-xs text-navy-400">{t('customerBookingSchedule')}</p><p className="mt-1 text-navy-100">{formatDate(booking.scheduled_at)}</p></div>
                </div>
                <div className="flex items-start gap-2.5 text-sm">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden />
                  <div><p className="text-xs text-navy-400">{t('profileLocation')}</p><p className="mt-1 text-navy-100">{[booking.city, booking.country].filter(Boolean).join(', ') || t('profileNotProvided')}</p></div>
                </div>
                <div className="flex items-start gap-2.5 text-sm">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden />
                  <div><p className="text-xs text-navy-400">{t('customerBookingAmount')}</p><p className="mt-1 text-navy-100">{formatAmount(booking.service_amount, booking.currency)}</p></div>
                </div>
                <div className="flex items-start gap-2.5 text-sm">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden />
                  <div><p className="text-xs text-navy-400">{t('customerBookingPayment')}</p><p className="mt-1 text-navy-100">{paymentLabel(booking.payment_status)}</p></div>
                </div>
              </div>
              {booking.status === 'completed' && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  {reviewedBookingIds.includes(booking.id) ? (
                    <p className="flex items-center gap-2 text-sm text-success-300"><CheckCircle2 className="h-4 w-4" aria-hidden />{t('customerReviewAlreadySubmitted')}</p>
                  ) : (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-white">{t('customerReviewWriteTitle')}</h3>
                      <div>
                        <p className="mb-2 text-xs text-navy-300">{t('customerReviewRating')}</p>
                        <div className="flex items-center gap-1" role="group" aria-label={t('customerReviewRating')}>
                          {[1, 2, 3, 4, 5].map((value) => {
                            const selected = (reviewRatings[booking.id] ?? 5) >= value;
                            return (
                              <button key={value} type="button" disabled={submittingReviewId === booking.id} onClick={() => setReviewRatings((current) => ({ ...current, [booking.id]: value }))} aria-label={`${value} / 5`} aria-pressed={(reviewRatings[booking.id] ?? 5) === value} className="rounded p-1 text-warning-300 transition hover:bg-white/10 disabled:opacity-50">
                                <Star className={`h-5 w-5 ${selected ? 'fill-current' : ''}`} aria-hidden />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <label className="block text-xs text-navy-300" htmlFor={`review-comment-${booking.id}`}>{t('customerReviewComment')}</label>
                      <textarea id={`review-comment-${booking.id}`} rows={3} maxLength={2000} value={reviewComments[booking.id] ?? ''} onChange={(event) => setReviewComments((current) => ({ ...current, [booking.id]: event.target.value }))} placeholder={t('customerReviewCommentPlaceholder')} disabled={submittingReviewId === booking.id} className="w-full rounded-lg border border-white/15 bg-navy-950/70 px-3 py-2 text-sm text-white placeholder:text-navy-500 focus:border-electric-400 focus:outline-none disabled:opacity-50" />
                      <button type="button" onClick={() => void submitReview(booking.id)} disabled={submittingReviewId !== null} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-50">
                        {submittingReviewId === booking.id ? t('customerReviewSubmitting') : t('customerReviewSubmit')}
                      </button>
                      {reviewMessages[booking.id] === 'success' && <p role="status" className="text-sm text-success-300">{t('customerReviewSuccess')}</p>}
                      {reviewMessages[booking.id] === 'error' && <p role="alert" className="text-sm text-danger-300">{t('customerReviewError')}</p>}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, MessageSquareText, RefreshCw, Star } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface CustomerReview {
  id: string;
  booking_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export function CustomerReviewsPage() {
  const { t, dir, lang } = useLanguage();
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadReviews = useCallback(async () => {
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
      .from('reviews')
      .select('id, booking_id, rating, comment, created_at')
      .eq('customer_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setFailed(true);
      setLoading(false);
      return;
    }

    setReviews((data ?? []) as CustomerReview[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('profileNotProvided');
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(date);
  };

  return (
    <div dir={dir} className="mx-auto max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t('customerReviewsTitle')}</h1>
          <p className="mt-2 text-sm text-navy-300">{t('customerReviewsIntro')}</p>
        </div>
        <button type="button" onClick={() => void loadReviews()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          {t('retry')}
        </button>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200" role="status">
          <MessageSquareText className="h-5 w-5 animate-pulse text-electric-400" aria-hidden />
          {t('customerReviewsLoading')}
        </div>
      ) : failed ? (
        <div role="alert" className="mt-8 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
            <div>
              <h2 className="font-semibold text-white">{t('customerReviewsErrorTitle')}</h2>
              <p className="mt-1 text-sm text-navy-200">{t('customerReviewsErrorDescription')}</p>
            </div>
          </div>
          <button type="button" onClick={() => void loadReviews()} className="mt-4 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">{t('retry')}</button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20">
            <Star className="h-7 w-7" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-white">{t('customerReviewsEmptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('customerReviewsEmptyDescription')}</p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <p className="text-xs text-navy-400">{t('customerReviewsRecentNote')}</p>
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-white/10 bg-navy-900/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-warning-300" aria-label={`${review.rating} / 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} className={`h-4 w-4 ${index < review.rating ? 'fill-current' : 'opacity-30'}`} aria-hidden />
                  ))}
                  <span className="ms-2 text-sm font-semibold text-white">{review.rating}/5</span>
                </div>
                <time className="text-xs text-navy-400" dateTime={review.created_at}>{formatDate(review.created_at)}</time>
              </div>
              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-navy-100">{review.comment}</p>
              <p className="mt-4 border-t border-white/10 pt-3 text-xs text-navy-400">{t('customerReviewBooking')} · {review.booking_id.slice(0, 8).toUpperCase()}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

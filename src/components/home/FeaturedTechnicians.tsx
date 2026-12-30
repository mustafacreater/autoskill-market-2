import { Link } from 'react-router-dom';
import { MapPin, Star, BadgeCheck } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';
import { useFeaturedTechnicians } from '../../lib/useFeaturedTechnicians';
import { LoadingState } from '../ui/LoadingState';
import { ErrorState } from '../ui/ErrorState';
import { EmptyState } from '../ui/EmptyState';
import { Badge } from '../ui/Badge';

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

function TechnicianCard({ technician }: { technician: ReturnType<typeof useFeaturedTechnicians>['technicians'][number] }) {
  const { t } = useLanguage();

  return (
    <article className="flex flex-col rounded-xl border border-white/10 bg-navy-900/60 p-5 transition-all hover:border-electric-500/50">
      <div className="flex items-center gap-3">
        {technician.avatar_url ? (
          <img
            src={technician.avatar_url}
            alt=""
            className="h-12 w-12 rounded-full object-cover ring-2 ring-electric-500/40"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-electric-500/15 text-sm font-bold text-electric-300 ring-2 ring-electric-500/40">
            {initials(technician.full_name)}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 truncate text-base font-semibold text-white">
            <span className="truncate">{technician.full_name}</span>
            {technician.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-electric-400" aria-label={t('verified')} />}
          </h3>
          {technician.headline && <p className="truncate text-sm text-navy-200">{technician.headline}</p>}
        </div>
      </div>

      {technician.specialities.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {technician.specialities.slice(0, 3).map((speciality) => (
            <Badge key={speciality} tone="info">
              {speciality}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-sm">
        <span className="inline-flex items-center gap-1 text-navy-100">
          {(technician.city || technician.country) && (
            <>
              <MapPin className="h-4 w-4 text-navy-300" aria-hidden />
              <span className="truncate">
                {[technician.city, technician.country].filter(Boolean).join(', ')}
              </span>
            </>
          )}
        </span>
        {technician.rating !== null && (
          <span className="inline-flex items-center gap-1 font-semibold text-warning-500">
            <Star className="h-4 w-4 fill-warning-500" aria-hidden />
            {technician.rating.toFixed(1)}
            <span className="font-normal text-navy-200">({technician.review_count} {t('reviews')})</span>
          </span>
        )}
      </div>
    </article>
  );
}

export function FeaturedTechnicians() {
  const { t } = useLanguage();
  const { technicians, status, reload } = useFeaturedTechnicians();

  return (
    <section className="mx-auto w-full max-w-7.5xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="featured-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="featured-heading" className="text-2xl font-bold text-white sm:text-3xl">
            {t('featuredTitle')}
          </h2>
          <p className="mt-2 text-sm text-navy-200 sm:text-base">{t('featuredSubtitle')}</p>
        </div>
        {status === 'ready' && technicians.length > 0 && (
          <Link
            to="/coming-soon"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-electric-400 transition-colors hover:text-electric-300"
          >
            {t('viewAll')}
          </Link>
        )}
      </div>

      <div className="mt-8">
        {status === 'loading' && <LoadingState label={t('loadingTechnicians')} />}
        {status === 'unconfigured' && (
          <EmptyState
            title={t('featuredSetupTitle')}
            description={t('featuredSetupDescription')}
          />
        )}
        {status === 'error' && (
          <ErrorState
            title={t('featuredErrorTitle')}
            message={t('featuredErrorMessage')}
            onRetry={reload}
          />
        )}
        {status === 'ready' && technicians.length === 0 && (
          <EmptyState
            title={t('featuredEmptyTitle')}
            description={t('featuredEmptyDescription')}
          />
        )}
        {status === 'ready' && technicians.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {technicians.map((technician) => (
              <TechnicianCard key={technician.id} technician={technician} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

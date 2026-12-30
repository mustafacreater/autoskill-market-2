import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
}: ErrorStateProps) {
  const { t, dir } = useLanguage();

  return (
    <div
      dir={dir}
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-error-500/30 bg-error-500/5 px-6 py-14 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-error-500/10">
        <AlertTriangle className="h-6 w-6 text-error-500" aria-hidden />
      </div>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-navy-200">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/10"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          {t('retry')}
        </button>
      )}
    </div>
  );
}

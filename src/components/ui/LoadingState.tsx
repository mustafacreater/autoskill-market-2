import { Spinner } from './Spinner';

interface LoadingStateProps {
  label?: string;
  fullHeight?: boolean;
}

export function LoadingState({ label = 'Loading…', fullHeight = false }: LoadingStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullHeight ? 'min-h-[50vh]' : 'py-16'
      }`}
    >
      <Spinner size="lg" label={label} />
      <p className="text-sm text-navy-200" role="status" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

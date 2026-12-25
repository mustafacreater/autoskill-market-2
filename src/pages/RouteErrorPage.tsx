import { useRouteError } from 'react-router-dom';
import { ErrorState } from '../components/ui/ErrorState';

export function RouteErrorPage() {
  const error = useRouteError();
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'An unexpected error occurred while rendering this page. Please try again.';

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <ErrorState title="Page failed to load" message={message} onRetry={() => window.location.reload()} />
    </div>
  );
}

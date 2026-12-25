import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/5 ring-1 ring-inset ring-white/15">
        <Compass className="h-7 w-7 text-navy-200" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-electric-400">
        Error 404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Page not found</h1>
      <p className="mt-3 text-sm leading-relaxed text-navy-200 sm:text-base">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link to="/" className="mt-8">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}

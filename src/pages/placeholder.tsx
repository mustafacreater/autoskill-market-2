import { Link } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function constructionContent(label: string) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-electric-500/15 ring-1 ring-inset ring-electric-500/30">
        <Hammer className="h-7 w-7 text-electric-400" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-white sm:text-3xl">{label}</h1>
      <p className="mt-3 text-sm leading-relaxed text-navy-200 sm:text-base">
        This part of AutoSkill Market is under construction. Check back soon as the platform takes
        shape.
      </p>
      <Link to="/" className="mt-8">
        <Button variant="secondary">Back to home</Button>
      </Link>
    </div>
  );
}

import { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

export function HeroSearch() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get('service');
    navigate('/coming-soon', query ? { state: { serviceQuery: String(query) } } : undefined);
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-8 w-full max-w-2xl" role="search">
      <label htmlFor="service-search" className="block text-base font-semibold text-white sm:text-lg">
        {t('searchLabel')}
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 text-navy-300 start-4"
            aria-hidden
          />
          <input
            id="service-search"
            name="service"
            type="search"
            placeholder={t('searchPlaceholder')}
            className="h-14 w-full rounded-xl border border-white/10 bg-navy-900/80 text-white placeholder:text-navy-300 outline-none transition-colors focus:border-electric-500 focus:ring-2 focus:ring-electric-500/40 ps-12 pe-4"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-electric-500 px-8 text-base font-semibold text-white shadow-sm shadow-electric-900/40 transition-colors hover:bg-electric-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-400"
        >
          {t('searchButton')}
          <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
      </div>
    </form>
  );
}

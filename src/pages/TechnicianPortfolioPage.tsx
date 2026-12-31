import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Image as ImageIcon, LoaderCircle, RefreshCw } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface PortfolioRecord {
  id: string;
  title: string;
  description: string | null;
  storage_path: string;
  media_type: string;
  created_at: string;
}

interface PortfolioDisplay extends PortfolioRecord {
  signedUrl: string | null;
}

export function TechnicianPortfolioPage() {
  const { t, dir, lang } = useLanguage();
  const [items, setItems] = useState<PortfolioDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    if (!supabase) {
      setFailed(true);
      setLoading(false);
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setFailed(true);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('portfolio_items')
      .select('id, title, description, storage_path, media_type, created_at')
      .eq('technician_id', authData.user.id)
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      setFailed(true);
      setLoading(false);
      return;
    }

    const records = (data ?? []) as PortfolioRecord[];
    const signed = await Promise.all(records.map(async (item) => {
      const { data: urlData, error: urlError } = await supabase!
        .storage.from('technician-portfolio').createSignedUrl(item.storage_path, 60 * 60);
      return { ...item, signedUrl: urlError ? null : urlData.signedUrl };
    }));
    setItems(signed);
    setLoading(false);
  }, []);

  useEffect(() => { void loadPortfolio(); }, [loadPortfolio]);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('profileNotProvided');
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(date);
  };

  return (
    <div dir={dir} className="mx-auto max-w-5xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t('techPortfolioTitle')}</h1>
          <p className="mt-2 text-sm text-navy-300">{t('techPortfolioIntro')}</p>
        </div>
        <button type="button" onClick={() => void loadPortfolio()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          {t('retry')}
        </button>
      </div>

      {loading ? (
        <div role="status" className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />
          {t('techPortfolioLoading')}
        </div>
      ) : failed ? (
        <div role="alert" className="mt-8 flex items-start gap-3 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
          <div><h2 className="font-semibold text-white">{t('techPortfolioErrorTitle')}</h2><p className="mt-1 text-sm text-navy-200">{t('techPortfolioErrorDescription')}</p></div>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20"><ImageIcon className="h-7 w-7" aria-hidden /></span>
          <h2 className="mt-5 text-lg font-semibold text-white">{t('techPortfolioEmptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('techPortfolioEmptyDescription')}</p>
        </div>
      ) : (
        <>
          <p className="mt-7 text-xs text-navy-400">{t('techPortfolioRecentNote')}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-white/10 bg-navy-900/60">
                <div className="aspect-[4/3] bg-navy-950">
                  {item.signedUrl && (item.media_type === 'image' || item.media_type.startsWith('image/')) ? (
                    <img src={item.signedUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
                  ) : item.signedUrl && (item.media_type === 'video' || item.media_type.startsWith('video/')) ? (
                    <video src={item.signedUrl} controls preload="metadata" className="h-full w-full object-contain" aria-label={item.title} />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-navy-400"><ImageIcon className="h-8 w-8" aria-hidden />{t('techPortfolioMediaUnavailable')}</div>
                  )}
                </div>
                <div className="p-4">
                  <h2 className="font-semibold text-white">{item.title}</h2>
                  {item.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-200">{item.description}</p>}
                  <p className="mt-3 text-xs text-navy-400">{formatDate(item.created_at)}</p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      <p className="mt-6 text-xs leading-relaxed text-navy-400">{t('techPortfolioReadOnlyNote')}</p>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, UserRound, ShieldCheck, AlertCircle, LoaderCircle } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type { DashboardRole } from '../components/layout/DashboardNav';
import { supabase } from '../lib/supabase';

interface ProfileRecord {
  full_name: string | null;
  country: string | null;
  city: string | null;
  avatar_url: string | null;
  role: DashboardRole;
}

export function ProfileSectionPage({ role }: { role: DashboardRole }) {
  const { t, dir } = useLanguage();
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) {
        if (active) { setFailed(true); setLoading(false); }
        return;
      }
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        if (active) { setFailed(true); setLoading(false); }
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, country, city, avatar_url, role')
        .eq('id', userData.user.id)
        .single();
      if (!active) return;
      if (error || !data || data.role !== role) {
        setFailed(true);
      } else {
        setProfile(data as ProfileRecord);
        setEmail(userData.user.email ?? '');
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [role]);

  const valueOrMissing = (value: string | null | undefined) => value?.trim() || t('profileNotProvided');

  return (
    <div dir={dir} className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t('sectionProfile')}</h1>
      <p className="mt-2 text-sm text-navy-300">{t('profileReadOnlyIntro')}</p>
      {loading ? (
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />
          {t('profileLoading')}
        </div>
      ) : failed || !profile ? (
        <div role="alert" className="mt-8 flex items-start gap-3 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
          <div>
            <h2 className="font-semibold text-white">{t('profileLoadError')}</h2>
            <p className="mt-1 text-sm text-navy-200">{t('profileLoadErrorDescription')}</p>
          </div>
        </div>
      ) : (
        <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-navy-900/60">
          <div className="flex items-center gap-4 border-b border-white/10 p-6">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-electric-500/30" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-electric-500/15 text-electric-300 ring-1 ring-inset ring-electric-500/25">
                <UserRound className="h-7 w-7" aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-white">{valueOrMissing(profile.full_name)}</h2>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-electric-500/10 px-2.5 py-1 text-xs font-medium text-electric-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                {t(role === 'technician' ? 'navTechnician' : 'navCustomer')}
              </span>
            </div>
          </div>
          <dl className="divide-y divide-white/10">
            <div className="flex items-center gap-3 p-5">
              <Mail className="h-5 w-5 shrink-0 text-electric-400" aria-hidden />
              <div className="min-w-0">
                <dt className="text-xs text-navy-300">{t('profileEmail')}</dt>
                <dd className="mt-1 break-all text-sm text-white">{email || t('profileNotProvided')}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 p-5">
              <MapPin className="h-5 w-5 shrink-0 text-electric-400" aria-hidden />
              <div className="min-w-0">
                <dt className="text-xs text-navy-300">{t('profileLocation')}</dt>
                <dd className="mt-1 text-sm text-white">{[profile.city, profile.country].filter(Boolean).join(', ') || t('profileNotProvided')}</dd>
              </div>
            </div>
          </dl>
          <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-navy-300">{t('profileReadOnlyNote')}</p>
            <Link to={`/dashboard/${role}/settings`} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-electric-400 focus:outline-none focus:ring-2 focus:ring-electric-300 focus:ring-offset-2 focus:ring-offset-navy-900">
              {t('profileEditButton')}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

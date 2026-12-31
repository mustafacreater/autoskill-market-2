import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Save, UserRound } from 'lucide-react';
import type { DashboardRole } from '../components/layout/DashboardNav';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface EditableProfile {
  full_name: string;
  city: string;
  country: string;
}

export function ProfileSettingsPage({ role }: { role: DashboardRole }) {
  const { t, dir } = useLanguage();
  const [values, setValues] = useState<EditableProfile>({ full_name: '', city: '', country: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'success' | 'error' | 'invalid'>('idle');

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) {
        if (active) { setLoadError(true); setLoading(false); }
        return;
      }
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        if (active) { setLoadError(true); setLoading(false); }
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, city, country, role')
        .eq('id', authData.user.id)
        .single();
      if (!active) return;
      if (error || !data || data.role !== role) {
        setLoadError(true);
      } else {
        setValues({
          full_name: data.full_name ?? '',
          city: data.city ?? '',
          country: data.country ?? '',
        });
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [role]);

  const updateField = (field: keyof EditableProfile, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setSaveState('idle');
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.full_name.trim()) {
      setSaveState('invalid');
      return;
    }
    if (!supabase || saving) return;
    setSaving(true);
    setSaveState('idle');
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setSaveState('error');
      setSaving(false);
      return;
    }
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: values.full_name.trim(),
        city: values.city.trim() || null,
        country: values.country.trim() || null,
      })
      .eq('id', authData.user.id)
      .eq('role', role);
    setSaveState(error ? 'error' : 'success');
    setSaving(false);
  };

  const inputClass = 'mt-2 min-h-11 w-full rounded-lg border border-white/15 bg-navy-950 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-navy-400 focus:border-electric-400 focus:ring-2 focus:ring-electric-400/20';

  return (
    <div dir={dir} className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t('sectionSettings')}</h1>
      <p className="mt-2 text-sm text-navy-300">{t('settingsIntro')}</p>

      {loading ? (
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />
          {t('profileLoading')}
        </div>
      ) : loadError ? (
        <div role="alert" className="mt-8 flex items-start gap-3 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
          <p className="text-sm text-white">{t('settingsLoadError')}</p>
        </div>
      ) : (
        <form onSubmit={save} className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-electric-500/15 text-electric-300">
              <UserRound className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-semibold text-white">{t('sectionProfile')}</h2>
              <p className="mt-0.5 text-xs text-navy-300">{t(role === 'technician' ? 'navTechnician' : 'navCustomer')}</p>
            </div>
          </div>

          <div className="space-y-5">
            <label className="block text-sm font-medium text-navy-100">
              {t('settingsName')}
              <input required maxLength={120} autoComplete="name" value={values.full_name} onChange={(event) => updateField('full_name', event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-navy-100">
              {t('settingsCity')}
              <input maxLength={100} autoComplete="address-level2" value={values.city} onChange={(event) => updateField('city', event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-navy-100">
              {t('settingsCountry')}
              <input maxLength={100} autoComplete="country-name" value={values.country} onChange={(event) => updateField('country', event.target.value)} className={inputClass} />
            </label>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-navy-300">{t('settingsProtectedNote')}</p>
          {saveState !== 'idle' && (
            <div role={saveState === 'error' || saveState === 'invalid' ? 'alert' : 'status'} className={`mt-5 flex items-center gap-2 text-sm ${saveState === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {saveState === 'success' ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <AlertCircle className="h-4 w-4" aria-hidden />}
              {saveState === 'success' ? t('settingsSaved') : saveState === 'invalid' ? t('settingsNameRequired') : t('settingsSaveError')}
            </div>
          )}
          <button type="submit" disabled={saving} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-electric-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
            {saving ? t('settingsSaving') : t('settingsSave')}
          </button>
        </form>
      )}
    </div>
  );
}

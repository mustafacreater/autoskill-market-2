import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

export function PasswordRecoveryPage({ mode }: { mode: 'request' | 'reset' }) {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    if (!supabase) {
      setNotice({ type: 'error', message: t('authServiceUnavailable') });
      return;
    }
    const values = new FormData(event.currentTarget);
    const email = String(values.get('email') ?? '').trim().toLowerCase();
    const password = String(values.get('password') ?? '');
    const confirm = String(values.get('confirmPassword') ?? '');
    if (mode === 'reset' && password !== confirm) {
      setNotice({ type: 'error', message: t('recoveryMismatch') });
      return;
    }
    setBusy(true);
    try {
      if (mode === 'request') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice({ type: 'success', message: t('recoverySent') });
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setNotice({ type: 'success', message: t('recoverySuccess') });
        window.setTimeout(() => navigate('/sign-in', { replace: true }), 1200);
      }
    } catch {
      setNotice({ type: 'error', message: mode === 'reset' ? t('recoveryInvalid') : t('authUnexpectedError') });
    } finally {
      setBusy(false);
    }
  }

  const inputClass = 'w-full rounded-xl border border-white/10 bg-navy-950/70 py-3.5 ps-11 pe-4 text-sm text-white outline-none placeholder:text-navy-300 focus:border-electric-400 focus:ring-2 focus:ring-electric-500/20';
  return (
    <section dir={dir} className="flex min-h-[calc(100vh-9rem)] items-center bg-navy-950 px-4 py-14 sm:px-6">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-white/10 bg-navy-900/80 p-6 shadow-2xl sm:p-10">
        <p className="text-sm font-semibold text-electric-300">AutoSkill Market 2.0</p>
        <h1 className="mt-3 text-2xl font-bold text-white">{t(mode === 'request' ? 'recoveryRequestTitle' : 'recoveryResetTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-navy-200">{t(mode === 'request' ? 'recoveryRequestDescription' : 'recoveryResetDescription')}</p>
        {notice && <p role={notice.type === 'error' ? 'alert' : 'status'} className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${notice.type === 'error' ? 'border-rose-400/30 bg-rose-400/10 text-rose-100' : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'}`}>{notice.message}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {mode === 'request' ? (
            <div>
              <label htmlFor="recovery-email" className="mb-2 block text-sm font-medium text-navy-100">{t('authEmail')}</label>
              <div className="relative"><Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" /><input id="recovery-email" name="email" type="email" autoComplete="email" required className={inputClass} placeholder="you@example.com" /></div>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="recovery-password" className="mb-2 block text-sm font-medium text-navy-100">{t('recoveryNewPassword')}</label>
                <div className="relative"><LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" /><input id="recovery-password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} /></div>
              </div>
              <div>
                <label htmlFor="recovery-confirm" className="mb-2 block text-sm font-medium text-navy-100">{t('recoveryConfirmPassword')}</label>
                <div className="relative"><LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" /><input id="recovery-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className={inputClass} /></div>
              </div>
            </>
          )}
          <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-electric-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-electric-600 disabled:cursor-not-allowed disabled:opacity-60">
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {busy ? t('authWorking') : t(mode === 'request' ? 'recoverySendLink' : 'recoverySave')}
            {!busy && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
          </button>
        </form>
        <Link to="/sign-in" className="mt-6 inline-block text-sm font-semibold text-electric-300 hover:text-electric-200">{t('recoveryBackToSignIn')}</Link>
      </div>
    </section>
  );
}

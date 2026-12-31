import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

type AuthMode = 'signin' | 'register';

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { t, dir } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [accountType, setAccountType] = useState<'customer' | 'professional'>('customer');
  const [notice, setNotice] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const isRegister = mode === 'register';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRegister) {
      const values = new FormData(event.currentTarget);
      const mismatch = values.get('password') !== values.get('confirmPassword');
      setPasswordMismatch(mismatch);
      if (mismatch) return;
    }
    setNotice(true);
  }

  const fieldClass = 'w-full rounded-xl border border-white/10 bg-navy-950/70 py-3.5 text-sm text-white outline-none transition placeholder:text-navy-300 focus:border-electric-400 focus:ring-2 focus:ring-electric-500/20 ps-11 pe-4';
  const labelClass = 'mb-2 block text-sm font-medium text-navy-100';

  return (
    <section dir={dir} className="relative isolate flex min-h-[calc(100vh-9rem)] items-center overflow-hidden bg-navy-950 px-4 py-14 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute -top-32 start-1/4 h-80 w-80 rounded-full bg-electric-500/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 end-0 h-96 w-96 rounded-full bg-blue-700/10 blur-3xl" />
      <div className="relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-navy-900/80 shadow-2xl shadow-black/20 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="hidden flex-col justify-between bg-gradient-to-br from-navy-800 to-navy-950 p-10 lg:flex">
          <div>
            <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-electric-400/30 bg-electric-500/10 text-electric-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-electric-300">AutoSkill Market 2.0</p>
            <h1 className="mt-5 text-3xl font-bold leading-tight text-white">{t('authSideTitle')}</h1>
            <p className="mt-4 max-w-sm text-sm leading-7 text-navy-200">{t('authSideDescription')}</p>
          </div>
          <p className="text-xs leading-6 text-navy-300">{t('authSecurityNote')}</p>
        </aside>

        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8">
            <p className="text-sm font-semibold text-electric-300">{isRegister ? t('authCreateEyebrow') : t('authWelcomeBack')}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">{isRegister ? t('authCreateTitle') : t('authSignInTitle')}</h2>
            <p className="mt-3 text-sm leading-6 text-navy-200">{isRegister ? t('authCreateDescription') : t('authSignInDescription')}</p>
          </div>

          {notice && (
            <div role="status" className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">
              <p className="font-semibold">{t('authNotConnectedTitle')}</p>
              <p className="mt-1">{t('authNotConnectedDescription')}</p>
            </div>
          )}

          {passwordMismatch && <p role="alert" className="mb-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-100">{t('authPasswordMismatch')}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <>
                <div>
                  <label htmlFor="full-name" className={labelClass}>{t('authFullName')}</label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                    <input id="full-name" name="fullName" autoComplete="name" required className={fieldClass} placeholder={t('authNamePlaceholder')} />
                  </div>
                </div>
                <fieldset>
                  <legend className={labelClass}>{t('authAccountType')}</legend>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setAccountType('customer')} aria-pressed={accountType === 'customer'} className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${accountType === 'customer' ? 'border-electric-400 bg-electric-500/10 text-white' : 'border-white/10 bg-navy-950/50 text-navy-200 hover:border-white/20'}`}>
                      {t('authCustomer')}
                    </button>
                    <button type="button" onClick={() => setAccountType('professional')} aria-pressed={accountType === 'professional'} className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${accountType === 'professional' ? 'border-electric-400 bg-electric-500/10 text-white' : 'border-white/10 bg-navy-950/50 text-navy-200 hover:border-white/20'}`}>
                      {t('authProfessional')}
                    </button>
                  </div>
                </fieldset>
              </>
            )}

            <div>
              <label htmlFor="email" className={labelClass}>{t('authEmail')}</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                <input id="email" name="email" type="email" autoComplete="email" required className={fieldClass} placeholder="you@example.com" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>{t('authPassword')}</label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} required className={`${fieldClass} pe-12`} placeholder={t('authPasswordPlaceholder')} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? t('authHidePassword') : t('authShowPassword')} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-navy-300 hover:text-white">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {isRegister && <p className="mt-2 text-xs text-navy-300">{t('authPasswordHint')}</p>}
            </div>

            {isRegister && (
              <div>
                <label htmlFor="confirm-password" className={labelClass}>{t('authConfirmPassword')}</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                  <input id="confirm-password" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required className={`${fieldClass} pe-12`} placeholder={t('authConfirmPlaceholder')} />
                  <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? t('authHidePassword') : t('authShowPassword')} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-navy-300 hover:text-white">
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {!isRegister && (
              <div className="flex justify-end">
                <span className="text-xs text-navy-300">{t('authForgotPasswordSoon')}</span>
              </div>
            )}

            <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-electric-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-electric-950/30 transition hover:bg-electric-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-300">
              {isRegister ? t('authCreateButton') : t('authSignInButton')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-navy-200">
            {isRegister ? t('authHaveAccount') : t('authNeedAccount')}{' '}
            <Link to={isRegister ? '/sign-in' : '/register'} className="font-semibold text-electric-300 hover:text-electric-200">
              {isRegister ? t('authSignInLink') : t('authRegisterLink')}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { DashboardNav, type DashboardRole } from '../components/layout/DashboardNav';
import { Logo } from '../components/ui/Logo';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

const roleLabels: Record<DashboardRole, 'navCustomer' | 'navTechnician' | 'navAdmin'> = {
  customer: 'navCustomer',
  technician: 'navTechnician',
  admin: 'navAdmin',
};

interface DashboardLayoutProps {
  role: DashboardRole;
}

export function DashboardLayout({ role }: DashboardLayoutProps) {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authRevision, setAuthRevision] = useState(0);
  const [profileRole, setProfileRole] = useState<DashboardRole | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [accessError, setAccessError] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      setProfileReady(true);
      setAccessError(true);
      return;
    }

    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setAuthRevision((revision) => revision + 1);
      setProfileRole(null);
      setProfileReady(false);
      setAccessError(false);
      if (!nextSession) setProfileReady(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAccessError(true);
      setSession(data.session);
      setAuthReady(true);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !session?.user || !supabase) return;
    let active = true;
    setProfileReady(false);
    void supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        const value = data?.role;
        if (error || (value !== 'customer' && value !== 'technician' && value !== 'admin')) {
          setAccessError(true);
          setProfileRole(null);
        } else {
          setAccessError(false);
          setProfileRole(value);
        }
        setProfileReady(true);
      });
    return () => {
      active = false;
    };
  }, [authReady, authRevision, session?.user.id]);

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (!error) navigate('/sign-in', { replace: true, state: { from: location } });
  };

  if (!authReady || (session && !profileReady)) {
    return (
      <div dir={dir} className="flex min-h-screen items-center justify-center px-4 text-sm text-navy-200">
        {t('authCheckingAccess')}
      </div>
    );
  }

  if (!session) return <Navigate to="/sign-in" replace state={{ from: location }} />;

  if (accessError || !profileRole) {
    return (
      <div dir={dir} className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-900 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">{t('authAccessUnavailable')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-200">{t('authAccessUnavailableDescription')}</p>
          <button onClick={signOut} className="mt-5 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400">
            {t('authSignOut')}
          </button>
        </div>
      </div>
    );
  }

  if (profileRole !== role) {
    return <Navigate to={`/dashboard/${profileRole}`} replace />;
  }

  return (
    <div dir={dir} className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7.5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-navy-100 ring-1 ring-inset ring-white/15">
              {t(roleLabels[role])} · {t('dashboardEyebrow')}
            </span>
            <button onClick={signOut} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white">
              {t('authSignOut')}
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7.5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
          <aside className="lg:w-56 lg:flex-shrink-0">
            <DashboardNav role={role} />
          </aside>
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

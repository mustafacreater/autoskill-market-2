import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Pencil, Plus, RefreshCw, Save, Tag, Trash2, Wrench, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
}

interface TechnicianService {
  id: string;
  technician_id: string;
  category_id: string;
  title: string;
  description: string;
  starting_price: number | string;
  currency: string;
  is_active: boolean;
  created_at: string;
}

interface ServiceForm {
  category_id: string;
  title: string;
  description: string;
  starting_price: string;
  currency: string;
}

const emptyForm: ServiceForm = {
  category_id: '',
  title: '',
  description: '',
  starting_price: '',
  currency: 'SAR',
};

const currencies = ['SAR', 'USD', 'PKR', 'AED', 'EUR', 'GBP'];

export function TechnicianServicesPage() {
  const { t, dir, lang } = useLanguage();
  const [userId, setUserId] = useState<string | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<TechnicianService[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const loadServices = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    setActionError('');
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
    setUserId(authData.user.id);

    const [categoryResult, serviceResult] = await Promise.all([
      supabase.from('service_categories').select('id, name, slug').eq('is_active', true).order('name'),
      supabase
        .from('technician_services')
        .select('id, technician_id, category_id, title, description, starting_price, currency, is_active, created_at')
        .eq('technician_id', authData.user.id)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (categoryResult.error || serviceResult.error) {
      setFailed(true);
      setLoading(false);
      return;
    }

    setCategories((categoryResult.data ?? []) as ServiceCategory[]);
    setServices((serviceResult.data ?? []) as TechnicianService[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadServices(); }, [loadServices]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, category_id: categories[0]?.id ?? '' });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (service: TechnicianService) => {
    setEditingId(service.id);
    setForm({
      category_id: service.category_id,
      title: service.title,
      description: service.description ?? '',
      starting_price: String(service.starting_price),
      currency: service.currency.trim() || 'SAR',
    });
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError('');
  };

  const saveService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    const price = Number(form.starting_price);
    if (!form.category_id || !form.title.trim() || form.starting_price.trim() === '' || !Number.isFinite(price) || price < 0) {
      setFormError(t('techServicesValidation'));
      return;
    }
    if (!supabase || !userId) {
      setFormError(t('techServicesSaveError'));
      return;
    }

    setSaving(true);
    const values = {
      category_id: form.category_id,
      title: form.title.trim(),
      description: form.description.trim(),
      starting_price: price,
      currency: form.currency,
    };

    const result = editingId
      ? await supabase.from('technician_services').update(values).eq('id', editingId).eq('technician_id', userId)
      : await supabase.from('technician_services').insert({ ...values, technician_id: userId, is_active: true });

    if (result.error) {
      setFormError(t('techServicesSaveError'));
      setSaving(false);
      return;
    }

    setSaving(false);
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    await loadServices();
  };

  const changeActive = async (service: TechnicianService) => {
    if (!supabase || !userId) return;
    setMutatingId(service.id);
    setActionError('');
    const { error } = await supabase
      .from('technician_services')
      .update({ is_active: !service.is_active })
      .eq('id', service.id)
      .eq('technician_id', userId);
    if (error) {
      setActionError(t('techServicesActionError'));
    } else {
      await loadServices();
    }
    setMutatingId(null);
  };

  const removeService = async (service: TechnicianService) => {
    if (!supabase || !userId) return;
    if (!window.confirm(t('techServicesDeleteConfirm'))) return;
    setMutatingId(service.id);
    setActionError('');
    const { error } = await supabase
      .from('technician_services')
      .delete()
      .eq('id', service.id)
      .eq('technician_id', userId);
    if (error) {
      setActionError(t('techServicesActionError'));
    } else {
      await loadServices();
    }
    setMutatingId(null);
  };

  const categoryName = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ?? t('profileNotProvided');

  const formatPrice = (amount: number | string, currency: string) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return String(amount);
    try {
      return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en', {
        style: 'currency',
        currency: currency.trim(),
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      return value.toFixed(2) + ' ' + currency.trim();
    }
  };

  return (
    <div dir={dir} className="mx-auto max-w-5xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t('techServicesTitle')}</h1>
          <p className="mt-2 text-sm text-navy-300">{t('techServicesIntro')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadServices()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 transition hover:border-electric-400 hover:text-white disabled:opacity-50">
            <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden />
            {t('retry')}
          </button>
          <button type="button" onClick={openCreate} disabled={categories.length === 0 || loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-50">
            <Plus className="h-4 w-4" aria-hidden />
            {t('techServicesAdd')}
          </button>
        </div>
      </div>

      {actionError && <div role="alert" className="mt-5 rounded-xl border border-danger-500/25 bg-danger-500/5 p-4 text-sm text-danger-200">{actionError}</div>}

      {loading ? (
        <div role="status" className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />
          {t('techServicesLoading')}
        </div>
      ) : failed ? (
        <div role="alert" className="mt-8 flex items-start gap-3 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden />
          <div><h2 className="font-semibold text-white">{t('techServicesErrorTitle')}</h2><p className="mt-1 text-sm text-navy-200">{t('techServicesErrorDescription')}</p></div>
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center">
          <Tag className="mx-auto h-8 w-8 text-electric-400" aria-hidden />
          <h2 className="mt-4 font-semibold text-white">{t('techServicesNoCategories')}</h2>
        </div>
      ) : services.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20"><Wrench className="h-7 w-7" aria-hidden /></span>
          <h2 className="mt-5 text-lg font-semibold text-white">{t('techServicesEmptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('techServicesEmptyDescription')}</p>
          <button type="button" onClick={openCreate} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400"><Plus className="h-4 w-4" aria-hidden />{t('techServicesAdd')}</button>
        </div>
      ) : (
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {services.map((service) => (
            <article key={service.id} className="rounded-2xl border border-white/10 bg-navy-900/60 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-electric-300"><Tag className="h-3.5 w-3.5" aria-hidden />{categoryName(service.category_id)}</span>
                  <h2 className="mt-2 break-words text-lg font-semibold text-white">{service.title}</h2>
                  {service.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-300">{service.description}</p>}
                </div>
                <span className={service.is_active ? 'shrink-0 rounded-full bg-success-500/10 px-2.5 py-1 text-xs font-semibold text-success-300 ring-1 ring-inset ring-success-500/25' : 'shrink-0 rounded-full bg-white/5 px-2.5 py-1 text-xs font-semibold text-navy-300 ring-1 ring-inset ring-white/10'}>
                  {service.is_active ? t('techServicesActive') : t('techServicesInactive')}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-4">
                <div><p className="text-xs text-navy-400">{t('techServicesStartingAt')}</p><p className="mt-1 text-xl font-bold text-white">{formatPrice(service.starting_price, service.currency)}</p></div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => openEdit(service)} disabled={mutatingId === service.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-navy-100 hover:border-electric-400 hover:text-white disabled:opacity-50"><Pencil className="h-3.5 w-3.5" aria-hidden />{t('techServicesEdit')}</button>
                  <button type="button" onClick={() => void changeActive(service)} disabled={mutatingId === service.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-navy-100 hover:border-electric-400 hover:text-white disabled:opacity-50">{mutatingId === service.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}{service.is_active ? t('techServicesDeactivate') : t('techServicesActivate')}</button>
                  <button type="button" onClick={() => void removeService(service)} disabled={mutatingId === service.id} aria-label={t('techServicesDelete')} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger-500/25 px-3 py-2 text-xs font-semibold text-danger-300 hover:bg-danger-500/10 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" aria-hidden />{t('techServicesDelete')}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="mt-8 rounded-2xl border border-electric-500/25 bg-navy-900/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{editingId ? t('techServicesEditTitle') : t('techServicesCreateTitle')}</h2>
            <button type="button" onClick={closeForm} disabled={saving} aria-label={t('techServicesClose')} className="rounded-lg p-2 text-navy-300 hover:bg-white/5 hover:text-white disabled:opacity-50"><X className="h-5 w-5" aria-hidden /></button>
          </div>
          <form onSubmit={saveService} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm text-navy-200 sm:col-span-2">
              <span>{t('techServicesCategory')}</span>
              <select required value={form.category_id} onChange={(event) => setForm((current) => ({ ...current, category_id: event.target.value }))} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400">
                <option value="">{t('techServicesChooseCategory')}</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm text-navy-200 sm:col-span-2">
              <span>{t('techServicesName')}</span>
              <input required maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder={t('techServicesNamePlaceholder')} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none placeholder:text-navy-500 focus:border-electric-400" />
            </label>
            <label className="grid gap-1.5 text-sm text-navy-200 sm:col-span-2">
              <span>{t('techServicesDescription')}</span>
              <textarea rows={3} maxLength={1500} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder={t('techServicesDescriptionPlaceholder')} className="rounded-lg border border-white/15 bg-navy-950 px-3 py-2.5 text-white outline-none placeholder:text-navy-500 focus:border-electric-400" />
            </label>
            <label className="grid gap-1.5 text-sm text-navy-200">
              <span>{t('techServicesPrice')}</span>
              <input required type="number" min="0" step="0.01" value={form.starting_price} onChange={(event) => setForm((current) => ({ ...current, starting_price: event.target.value }))} placeholder="0.00" className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none placeholder:text-navy-500 focus:border-electric-400" />
            </label>
            <label className="grid gap-1.5 text-sm text-navy-200">
              <span>{t('techServicesCurrency')}</span>
              <select value={form.currency} onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value }))} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400">
                {currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
              </select>
            </label>
            {formError && <p role="alert" className="text-sm text-danger-300 sm:col-span-2">{formError}</p>}
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={closeForm} disabled={saving} className="min-h-10 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-navy-200 hover:text-white disabled:opacity-50">{t('techServicesCancel')}</button>
              <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}{saving ? t('techServicesSaving') : t('techServicesSave')}</button>
            </div>
          </form>
        </div>
      )}
      <p className="mt-6 text-xs leading-relaxed text-navy-400">{t('techServicesSecurityNote')}</p>
    </div>
  );
}

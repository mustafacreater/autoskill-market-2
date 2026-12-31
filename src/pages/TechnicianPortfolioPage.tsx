import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { AlertCircle, Image as ImageIcon, LoaderCircle, Pencil, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react';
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
interface PortfolioDisplay extends PortfolioRecord { signedUrl: string | null }
interface PortfolioForm { title: string; description: string; files: File[] }
const emptyForm: PortfolioForm = { title: '', description: '', files: [] };
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

export function TechnicianPortfolioPage() {
  const { t, dir, lang } = useLanguage();
  const [items, setItems] = useState<PortfolioDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioDisplay | null>(null);
  const [form, setForm] = useState<PortfolioForm>(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true); setFailed(false); setActionError('');
    if (!supabase) { setFailed(true); setLoading(false); return; }
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) { setFailed(true); setLoading(false); return; }
    const { data, error } = await supabase.from('portfolio_items')
      .select('id, title, description, storage_path, media_type, created_at')
      .eq('technician_id', authData.user.id).order('created_at', { ascending: false }).limit(60);
    if (error) { setFailed(true); setLoading(false); return; }
    const records = (data ?? []) as PortfolioRecord[];
    const signed = await Promise.all(records.map(async (item) => {
      const { data: urlData, error: urlError } = await supabase!.storage.from('technician-portfolio').createSignedUrl(item.storage_path, 60 * 60);
      return { ...item, signedUrl: urlError ? null : urlData.signedUrl };
    }));
    setItems(signed); setLoading(false);
  }, []);
  useEffect(() => { void loadPortfolio(); }, [loadPortfolio]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormError(''); setFormOpen(true); };
  const openEdit = (item: PortfolioDisplay) => {
    setEditing(item); setForm({ title: item.title, description: item.description ?? '', files: [] }); setFormError(''); setFormOpen(true);
  };
  const closeForm = () => { if (saving) return; setFormOpen(false); setEditing(null); setForm(emptyForm); setFormError(''); };
  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    const invalidType = files.some((file) => !allowedTypes.includes(file.type));
    const oversized = files.some((file) => file.size > MAX_FILE_SIZE);
    if (invalidType) { setFormError(t('techPortfolioFileTypeError')); event.target.value = ''; return; }
    if (oversized) { setFormError(t('techPortfolioFileSizeError')); event.target.value = ''; return; }
    setForm((current) => ({ ...current, files })); setFormError('');
  };

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setFormError('');
    if (!form.title.trim()) { setFormError(t('techPortfolioValidation')); return; }
    if (!editing && form.files.length === 0) { setFormError(t('techPortfolioFileRequired')); return; }
    if (!supabase) { setFormError(t('techPortfolioSaveError')); return; }
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) { setFormError(t('techPortfolioSaveError')); return; }
    setSaving(true);
    let newPath: string | null = null;
    let newMediaType: string | null = null;
    const uploadedPaths: string[] = [];
    const values = { title: form.title.trim(), description: form.description.trim() || null };

    if (editing) {
      const file = form.files[0] ?? null;
      if (file) {
        const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
        newPath = authData.user.id + '/' + crypto.randomUUID() + '.' + extension;
        newMediaType = file.type.startsWith('video/') ? 'video' : 'image';
        const { error: uploadError } = await supabase.storage.from('technician-portfolio').upload(newPath, file, { upsert: false, contentType: file.type });
        if (uploadError) { setFormError(t('techPortfolioUploadError')); setSaving(false); return; }
        uploadedPaths.push(newPath);
      }
      const result = await supabase.from('portfolio_items').update({ ...values, ...(newPath ? { storage_path: newPath, media_type: newMediaType } : {}) }).eq('id', editing.id).eq('technician_id', authData.user.id);
      if (result.error) {
        if (uploadedPaths.length) await supabase.storage.from('technician-portfolio').remove(uploadedPaths);
        setFormError(t('techPortfolioSaveError')); setSaving(false); return;
      }
    } else {
      const records = [];
      for (const file of form.files) {
        const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
        const path = authData.user.id + '/' + crypto.randomUUID() + '.' + extension;
        const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
        const { error: uploadError } = await supabase.storage.from('technician-portfolio').upload(path, file, { upsert: false, contentType: file.type });
        if (uploadError) {
          if (uploadedPaths.length) await supabase.storage.from('technician-portfolio').remove(uploadedPaths);
          setFormError(t('techPortfolioUploadError')); setSaving(false); return;
        }
        uploadedPaths.push(path);
        records.push({ ...values, technician_id: authData.user.id, storage_path: path, media_type: mediaType });
      }
      const result = await supabase.from('portfolio_items').insert(records);
      if (result.error) {
        if (uploadedPaths.length) await supabase.storage.from('technician-portfolio').remove(uploadedPaths);
        setFormError(t('techPortfolioSaveError')); setSaving(false); return;
      }
    }
    if (editing && newPath) {
      const { error: oldFileError } = await supabase.storage.from('technician-portfolio').remove([editing.storage_path]);
      if (oldFileError) setActionError(t('techPortfolioOldFileCleanupError'));
    }
    setSaving(false); setFormOpen(false); setEditing(null); setForm(emptyForm); await loadPortfolio();
  };

  const removeItem = async (item: PortfolioDisplay) => {
    if (!supabase || !window.confirm(t('techPortfolioDeleteConfirm'))) return;
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;
    setMutatingId(item.id); setActionError('');
    const { error } = await supabase.from('portfolio_items').delete().eq('id', item.id).eq('technician_id', authData.user.id);
    if (error) { setActionError(t('techPortfolioActionError')); setMutatingId(null); return; }
    const { error: storageError } = await supabase.storage.from('technician-portfolio').remove([item.storage_path]);
    if (storageError) setActionError(t('techPortfolioOldFileCleanupError'));
    await loadPortfolio(); setMutatingId(null);
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('profileNotProvided');
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(date);
  };

  return (
    <div dir={dir} className="mx-auto max-w-5xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-400">{t('dashboardEyebrow')}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-white sm:text-3xl">{t('techPortfolioTitle')}</h1><p className="mt-2 text-sm text-navy-300">{t('techPortfolioIntro')}</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadPortfolio()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-navy-100 hover:border-electric-400 hover:text-white disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />{t('retry')}</button>
          <button type="button" onClick={openCreate} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden />{t('techPortfolioAdd')}</button>
        </div>
      </div>
      {actionError && <p role="alert" className="mt-5 rounded-xl border border-danger-500/25 bg-danger-500/5 p-4 text-sm text-danger-200">{actionError}</p>}
      {loading ? <div role="status" className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-6 text-sm text-navy-200"><LoaderCircle className="h-5 w-5 animate-spin text-electric-400" aria-hidden />{t('techPortfolioLoading')}</div>
      : failed ? <div role="alert" className="mt-8 flex items-start gap-3 rounded-xl border border-danger-500/25 bg-danger-500/5 p-5"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-400" aria-hidden /><div><h2 className="font-semibold text-white">{t('techPortfolioErrorTitle')}</h2><p className="mt-1 text-sm text-navy-200">{t('techPortfolioErrorDescription')}</p></div></div>
      : items.length === 0 ? <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/60 p-7 text-center sm:p-10"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-500/10 text-electric-400 ring-1 ring-inset ring-electric-500/20"><ImageIcon className="h-7 w-7" aria-hidden /></span><h2 className="mt-5 text-lg font-semibold text-white">{t('techPortfolioEmptyTitle')}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-300">{t('techPortfolioEmptyDescription')}</p><button type="button" onClick={openCreate} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400"><Plus className="h-4 w-4" aria-hidden />{t('techPortfolioAdd')}</button></div>
      : <><p className="mt-7 text-xs text-navy-400">{t('techPortfolioRecentNote')}</p><div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-white/10 bg-navy-900/60"><div className="aspect-[4/3] bg-navy-950">{item.signedUrl && (item.media_type === 'image' || item.media_type.startsWith('image/')) ? <img src={item.signedUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover" /> : item.signedUrl && (item.media_type === 'video' || item.media_type.startsWith('video/')) ? <video src={item.signedUrl} controls preload="metadata" className="h-full w-full object-contain" aria-label={item.title} /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-navy-400"><ImageIcon className="h-8 w-8" aria-hidden />{t('techPortfolioMediaUnavailable')}</div>}</div><div className="p-4"><h2 className="font-semibold text-white">{item.title}</h2>{item.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-200">{item.description}</p>}<p className="mt-3 text-xs text-navy-400">{formatDate(item.created_at)}</p><div className="mt-4 flex gap-2 border-t border-white/10 pt-3"><button type="button" onClick={() => openEdit(item)} disabled={mutatingId === item.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-navy-100 hover:border-electric-400 hover:text-white disabled:opacity-50"><Pencil className="h-3.5 w-3.5" aria-hidden />{t('techPortfolioEdit')}</button><button type="button" onClick={() => void removeItem(item)} disabled={mutatingId === item.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger-500/25 px-3 py-2 text-xs font-semibold text-danger-300 hover:bg-danger-500/10 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" aria-hidden />{mutatingId === item.id ? t('techPortfolioDeleting') : t('techPortfolioDelete')}</button></div></div></article>)}</div></>}
      {formOpen && <section className="mt-8 rounded-2xl border border-electric-500/25 bg-navy-900/80 p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-white">{editing ? t('techPortfolioEditTitle') : t('techPortfolioCreateTitle')}</h2><button type="button" onClick={closeForm} disabled={saving} aria-label={t('techPortfolioClose')} className="rounded-lg p-2 text-navy-300 hover:bg-white/5 hover:text-white disabled:opacity-50"><X className="h-5 w-5" aria-hidden /></button></div><form onSubmit={saveItem} className="mt-5 grid gap-4"><label className="grid gap-1.5 text-sm text-navy-200"><span>{t('techPortfolioName')}</span><input required maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400" /></label><label className="grid gap-1.5 text-sm text-navy-200"><span>{t('techPortfolioDescription')}</span><textarea rows={3} maxLength={1500} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="rounded-lg border border-white/15 bg-navy-950 px-3 py-2.5 text-white outline-none focus:border-electric-400" /></label><label className="grid gap-1.5 text-sm text-navy-200"><span>{editing ? t('techPortfolioReplaceFile') : t('techPortfolioFile')}</span><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple={!editing} onChange={chooseFile} className="block w-full text-sm text-navy-200 file:me-3 file:rounded-lg file:border-0 file:bg-electric-500/15 file:px-3 file:py-2 file:font-semibold file:text-electric-200" /><span className="text-xs text-navy-400">{t('techPortfolioFileHint')}</span>{form.files.length > 0 && <span className="text-xs text-electric-300">{form.files.map((file) => file.name).join(', ')}</span>}</label>{formError && <p role="alert" className="text-sm text-danger-300">{formError}</p>}<div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={closeForm} disabled={saving} className="min-h-10 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-navy-200 hover:text-white disabled:opacity-50">{t('techPortfolioCancel')}</button><button type="submit" disabled={saving} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}{saving ? t('techPortfolioSaving') : t('techPortfolioSave')}</button></div></form></section>}
      <p className="mt-6 text-xs leading-relaxed text-navy-400">{t('techPortfolioSecurityNote')}</p>
    </div>
  );
}

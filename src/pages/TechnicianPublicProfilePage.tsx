import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Star, BriefcaseBusiness, Image as ImageIcon, CalendarClock, LoaderCircle } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';

interface TechnicianProfile {
  id: string;
  full_name: string;
  country: string | null;
  city: string | null;
  headline: string | null;
  bio: string | null;
  years_experience: number | null;
  hourly_or_starting_rate: number | null;
  currency: string | null;
  average_rating: number | null;
  review_count: number | null;
  is_available: boolean | null;
  avatar_url: string | null;
  cover_url: string | null;
  category_slug: string | null;
}
interface TechnicianService {
  id: string;
  title: string;
  description: string | null;
  starting_price: number | string;
  currency: string;
}
interface Review { id: string; rating: number; comment: string | null; created_at: string; }
interface PortfolioItem { id: string; title: string; description: string | null; media_type: string; url: string | null; }

export function TechnicianPublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { lang, dir } = useLanguage();
  const navigate = useNavigate();
  const ar = lang === 'ar';
  const [profile, setProfile] = useState<TechnicianProfile | null>(null);
  const [services, setServices] = useState<TechnicianService[]>([]);
  const [servicesUnavailable, setServicesUnavailable] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsUnavailable, setReviewsUnavailable] = useState(false);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [portfolioUnavailable, setPortfolioUnavailable] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [selectedService, setSelectedService] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingNotice, setBookingNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const client = supabase;
      if (!client || !id) { setStatus('error'); return; }
      setStatus('loading');
      try {
        const { data, error } = await client
          .from('marketplace_technicians')
          .select('id, full_name, country, city, headline, bio, years_experience, hourly_or_starting_rate, currency, average_rating, review_count, is_available, avatar_url, cover_url, category_slug')
          .eq('id', id);
        if (!active) return;
        if (error || !data || data.length === 0) { setStatus('error'); return; }
        const technician = data[0] as TechnicianProfile;
        setProfile(technician);
        setCity(technician.city ?? '');
        setCountry(technician.country ?? '');

        const [serviceResult, reviewResult, portfolioResult] = await Promise.all([
          client.from('technician_services').select('id, title, description, starting_price, currency').eq('technician_id', id).eq('is_active', true).order('created_at', { ascending: true }),
          client.rpc('get_public_technician_reviews', { p_technician_id: id, p_limit: 20 }),
          client.from('portfolio_items').select('id, title, description, storage_path, media_type').eq('technician_id', id).order('created_at', { ascending: false }).limit(12),
        ]);
        if (!active) return;
        setServicesUnavailable(Boolean(serviceResult.error));
        const activeServices = (serviceResult.data ?? []) as TechnicianService[];
        setServices(activeServices);
        setSelectedService(activeServices[0]?.id ?? '');
        setReviewsUnavailable(Boolean(reviewResult.error));
        setReviews((reviewResult.data ?? []) as Review[]);
        setPortfolioUnavailable(Boolean(portfolioResult.error));
        const items = await Promise.all((portfolioResult.data ?? []).map(async (item) => {
          try {
            const { data: signed, error: signedError } = await client.storage
              .from('technician-portfolio')
              .createSignedUrl(item.storage_path, 1800);
            return {
              id: item.id,
              title: item.title,
              description: item.description,
              media_type: item.media_type,
              url: signedError ? null : signed?.signedUrl ?? null,
            };
          } catch {
            return {
              id: item.id,
              title: item.title,
              description: item.description,
              media_type: item.media_type,
              url: null,
            };
          }
        }));
        if (active) {
          setPortfolio(items);
          setStatus('ready');
        }
      } catch {
        if (active) setStatus('error');
      }
    };
    void load();
    return () => { active = false; };
  }, [id]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBookingNotice(null);
    const client = supabase;
    const service = services.find((item) => item.id === selectedService);
    if (!client || !id || !service) {
      setBookingNotice({ type: 'error', message: ar ? 'يرجى اختيار خدمة صالحة.' : 'Please choose a valid service.' });
      return;
    }
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData.user) {
      navigate('/sign-in');
      return;
    }
    const { data: account, error: accountError } = await client.from('profiles').select('role').eq('id', userData.user.id).single();
    if (accountError || account?.role !== 'customer') {
      setBookingNotice({ type: 'error', message: ar ? 'يرجى تسجيل الدخول بحساب عميل لطلب الخدمة.' : 'Please sign in with a customer account to request a service.' });
      return;
    }
    const schedule = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(schedule.getTime()) || schedule.getTime() <= Date.now()) {
      setBookingNotice({ type: 'error', message: ar ? 'يرجى اختيار موعد مستقبلي.' : 'Please choose a future date and time.' });
      return;
    }
    if (!description.trim()) {
      setBookingNotice({ type: 'error', message: ar ? 'يرجى وصف العمل المطلوب.' : 'Please describe the work you need.' });
      return;
    }
    setBookingBusy(true);
    try {
      const { data: bookingId, error } = await client.rpc('create_booking', {
        p_technician_id: id,
        p_service_id: service.id,
        p_description: description.trim(),
        p_scheduled_at: schedule.toISOString(),
        p_country: country.trim() || null,
        p_city: city.trim() || null,
        p_currency: service.currency,
        p_service_amount: Number(service.starting_price),
      });
      if (error) throw error;
      if (!bookingId) throw new Error('The booking request was not confirmed.');
      setBookingNotice({ type: 'success', message: ar ? 'تم إرسال طلبك بنجاح. يمكنك متابعة حالته من حجوزاتي.' : 'Your booking request was sent. You can track it in My Bookings.' });
      setDescription('');
      setScheduledAt('');
      navigate('/dashboard/customer/bookings', { state: { bookingCreated: true, bookingId } });
    } catch (error) {
      const message = error instanceof Error ? error.message : (ar ? 'تعذر إرسال الطلب. حاول مرة أخرى.' : 'We could not send your request. Please try again.');
      setBookingNotice({ type: 'error', message });
    } finally {
      setBookingBusy(false);
    }
  }

  const labels = ar
    ? { back: 'العودة إلى مقدمي الخدمات', experience: 'سنوات الخبرة', available: 'متاح لاستقبال الطلبات', unavailable: 'غير متاح حاليًا', services: 'الخدمات المنشورة', portfolio: 'معرض الأعمال', reviews: 'تقييمات العملاء', noBio: 'لم يضف مقدم الخدمة نبذة بعد.', noServices: 'لا توجد خدمات منشورة حاليًا.', servicesUnavailable: 'تعذر تحميل الخدمات حاليًا.', noPortfolio: 'لم تتم إضافة أعمال إلى المعرض بعد.', portfolioUnavailable: 'تعذر تحميل معرض الأعمال حاليًا.', noReviews: 'لا توجد تقييمات منشورة بعد.', reviewsUnavailable: 'تعذر تحميل التقييمات حاليًا.', from: 'يبدأ من', request: 'طلب هذه الخدمة', requestTitle: 'طلب خدمة', details: 'اشرح العمل الذي تحتاجه', schedule: 'التاريخ والوقت المطلوبان', city: 'المدينة', country: 'الدولة', send: 'إرسال طلب الحجز', sending: 'جارٍ إرسال الطلب...' }
    : { back: 'Back to service professionals', experience: 'years of experience', available: 'Available for requests', unavailable: 'Currently unavailable', services: 'Published services', portfolio: 'Work portfolio', reviews: 'Customer reviews', noBio: 'This professional has not added a biography yet.', noServices: 'No services are currently published.', servicesUnavailable: 'Services are temporarily unavailable.', noPortfolio: 'No portfolio work has been added yet.', portfolioUnavailable: 'The work portfolio is temporarily unavailable.', noReviews: 'No published reviews yet.', reviewsUnavailable: 'Reviews are temporarily unavailable.', from: 'Starting at', request: 'Request this service', requestTitle: 'Request a service', details: 'Describe the work you need', schedule: 'Preferred date and time', city: 'City', country: 'Country', send: 'Send booking request', sending: 'Sending request...' };

  if (status === 'loading') return <main dir={dir} className="mx-auto max-w-5xl px-4 py-12"><LoadingState label={ar ? 'جارٍ تحميل الملف...' : 'Loading profile...'} /></main>;
  if (status === 'error' || !profile) return <main dir={dir} className="mx-auto max-w-5xl px-4 py-12"><ErrorState title={ar ? 'تعذر العثور على الملف' : 'Profile unavailable'} message={ar ? 'قد يكون الملف غير موجود أو غير منشور.' : 'This profile may not exist or may no longer be published.'} /></main>;

  const categoryName = profile.category_slug?.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  return (
    <main dir={dir} className="mx-auto min-h-[65vh] max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/find" className="inline-flex items-center gap-2 text-sm font-semibold text-electric-400 hover:text-electric-300"><ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />{labels.back}</Link>
      <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-navy-900/70">
        {profile.cover_url && <img src={profile.cover_url} alt="" className="h-44 w-full object-cover sm:h-56" />}
        <div className="p-5 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-20 w-20 rounded-2xl object-cover ring-2 ring-electric-500/40" /> : <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-electric-500/15 text-2xl font-bold text-electric-300">{profile.full_name.split(' ').slice(0,2).map((part) => part[0]).join('').toUpperCase()}</span>}
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-white sm:text-3xl">{profile.full_name}</h1>
              {profile.headline && <p className="mt-2 text-base text-navy-100">{profile.headline}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-navy-200">
                {(profile.city || profile.country) && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden />{[profile.city, profile.country].filter(Boolean).join(', ')}</span>}
                {profile.years_experience !== null && <span className="inline-flex items-center gap-1"><BriefcaseBusiness className="h-4 w-4" aria-hidden />{profile.years_experience} {labels.experience}</span>}
                {profile.average_rating !== null && <span className="inline-flex items-center gap-1 text-amber-300"><Star className="h-4 w-4 fill-current" aria-hidden />{Number(profile.average_rating).toFixed(1)} ({profile.review_count ?? 0})</span>}
              </div>
            </div>
            <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${profile.is_available ? 'bg-emerald-500/10 text-emerald-300' : 'bg-white/5 text-navy-300'}`}>{profile.is_available ? labels.available : labels.unavailable}</span>
          </div>
          <p className="mt-6 whitespace-pre-line text-sm leading-7 text-navy-100">{profile.bio?.trim() || labels.noBio}</p>
          {profile.hourly_or_starting_rate !== null && <p className="mt-5 text-sm text-navy-200">{labels.from} <strong className="text-white">{Number(profile.hourly_or_starting_rate).toLocaleString()} {profile.currency?.trim()}</strong></p>}
          {categoryName && <span className="mt-4 inline-flex rounded-full bg-electric-500/10 px-3 py-1 text-xs font-medium text-electric-300">{categoryName}</span>}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-white">{labels.services}</h2>
        {servicesUnavailable ? <div className="mt-4"><EmptyState title={labels.servicesUnavailable} description={ar ? 'يرجى المحاولة مرة أخرى لاحقًا.' : 'Please try again later.'} /></div> : services.length === 0 ? <div className="mt-4"><EmptyState title={labels.noServices} description={ar ? 'قد ينشر مقدم الخدمة خدماته لاحقًا.' : 'This professional may publish services later.'} /></div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{services.map((service) => <article key={service.id} className={`rounded-xl border bg-navy-900/60 p-5 ${selectedService === service.id ? 'border-electric-400/60' : 'border-white/10'}`}><h3 className="font-semibold text-white">{service.title}</h3>{service.description && <p className="mt-2 text-sm leading-6 text-navy-300">{service.description}</p>}<p className="mt-3 text-sm text-navy-200">{labels.from} <strong className="text-white">{Number(service.starting_price).toLocaleString()} {service.currency.trim()}</strong></p><button type="button" disabled={!profile.is_available} onClick={() => { setSelectedService(service.id); document.getElementById('booking-request')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="mt-4 min-h-10 rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-50">{labels.request}</button></article>)}</div>}
      </section>

      {profile.is_available && services.length > 0 && <section id="booking-request" className="mt-10 scroll-mt-6 rounded-2xl border border-electric-500/25 bg-navy-900/70 p-5 sm:p-7"><div className="flex items-center gap-3"><CalendarClock className="h-6 w-6 text-electric-300" aria-hidden /><h2 className="text-xl font-bold text-white">{labels.requestTitle}</h2></div><form onSubmit={submitBooking} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm text-navy-200 sm:col-span-2"><span>{labels.details}</span><textarea required maxLength={2000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="rounded-lg border border-white/15 bg-navy-950 px-3 py-2.5 text-white outline-none focus:border-electric-400" /></label><label className="grid gap-1.5 text-sm text-navy-200"><span>{labels.schedule}</span><input required type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400" /></label><label className="grid gap-1.5 text-sm text-navy-200"><span>{labels.city}</span><input maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400" /></label><label className="grid gap-1.5 text-sm text-navy-200"><span>{labels.country}</span><input maxLength={100} value={country} onChange={(event) => setCountry(event.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-navy-950 px-3 text-white outline-none focus:border-electric-400" /></label>{bookingNotice && <p role={bookingNotice.type === 'error' ? 'alert' : 'status'} className={`text-sm sm:col-span-2 ${bookingNotice.type === 'error' ? 'text-danger-300' : 'text-success-300'}`}>{bookingNotice.message}</p>}<button type="submit" disabled={bookingBusy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-electric-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-electric-400 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2">{bookingBusy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}{bookingBusy ? labels.sending : labels.send}</button></form><p className="mt-4 text-xs text-navy-400">{ar ? 'سيتم إرسال طلبك إلى مقدم الخدمة. لا يتم تحصيل أي دفعة عبر هذا النموذج.' : 'Your request is sent to the professional. This form does not collect a payment.'}</p></section>}

      <section className="mt-10"><h2 className="text-xl font-bold text-white">{labels.portfolio}</h2>{portfolioUnavailable ? <div className="mt-4"><EmptyState title={labels.portfolioUnavailable} description={ar ? 'يرجى المحاولة مرة أخرى لاحقًا.' : 'Please try again later.'} /></div> : portfolio.length === 0 ? <div className="mt-4"><EmptyState title={labels.noPortfolio} description={ar ? 'سيظهر هنا العمل الذي يشاركه مقدم الخدمة.' : 'Work shared by this professional will appear here.'} /></div> : <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{portfolio.map((item) => <article key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-navy-900/60">{item.url && item.media_type === 'image' ? <img src={item.url} alt={item.title} className="aspect-video w-full object-cover" /> : <div className="flex aspect-video items-center justify-center bg-navy-800"><ImageIcon className="h-8 w-8 text-navy-400" aria-hidden /></div>}<div className="p-4"><h3 className="font-semibold text-white">{item.title}</h3>{item.description && <p className="mt-2 text-sm text-navy-200">{item.description}</p>}</div></article>)}</div>}</section>
      <section className="mt-10"><h2 className="text-xl font-bold text-white">{labels.reviews}</h2>{reviewsUnavailable ? <div className="mt-4"><EmptyState title={labels.reviewsUnavailable} description={ar ? 'يرجى المحاولة مرة أخرى لاحقًا.' : 'Please try again later.'} /></div> : reviews.length === 0 ? <div className="mt-4"><EmptyState title={labels.noReviews} description={ar ? 'ستظهر التقييمات بعد نشرها.' : 'Customer feedback will appear here when published.'} /></div> : <div className="mt-4 space-y-3">{reviews.map((review) => <article key={review.id} className="rounded-xl border border-white/10 bg-navy-900/60 p-5"><div className="flex items-center gap-1 text-amber-300"><Star className="h-4 w-4 fill-current" aria-hidden />{review.rating}/5</div>{review.comment && <p className="mt-3 text-sm leading-6 text-navy-100">{review.comment}</p>}<p className="mt-3 text-xs text-navy-400">{new Intl.DateTimeFormat(ar ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(review.created_at))}</p></article>)}</div>}</section>
    </main>
  );
}

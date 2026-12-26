import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type Language = 'en' | 'ar';

const en = {
  heroBadge: 'AutoSkill Market 2.0',
  heroTitle: 'Expert care for your vehicle,',
  heroTitleAccent: 'wherever you are',
  heroSubtitle:
    'The international marketplace connecting vehicle owners with trusted, verified automotive technicians — from bodywork to electric vehicles.',
  searchLabel: 'What service does your vehicle need?',
  searchPlaceholder: 'e.g. brake repair, paint, EV battery check…',
  searchButton: 'Search',
  languageToggle: 'العربية',
  categoriesTitle: 'Browse by service',
  categoriesSubtitle: 'Find the right specialist for any job',
  categoriesCta: 'Explore',
  featuredTitle: 'Featured technicians',
  featuredSubtitle: 'Top-rated professionals on the marketplace',
  featuredEmptyTitle: 'No featured technicians yet',
  featuredEmptyDescription: 'Verified technicians will appear here as they join the marketplace. Check back soon.',
  featuredErrorTitle: 'Could not load technicians',
  featuredErrorMessage: 'We had trouble reaching the marketplace. Please try again.',
  bookingsTitle: 'Upcoming bookings',
  bookingsSubtitle: 'Your scheduled services at a glance',
  bookingsSignedOutTitle: 'Sign in to see your bookings',
  bookingsSignedOutDescription: 'Your upcoming service appointments will appear here once you are signed in as a customer.',
  bookingsEmptyTitle: 'No upcoming bookings',
  bookingsEmptyDescription: 'When you book a service, it will show up here.',
  bookingsErrorTitle: 'Could not load bookings',
  bookingsErrorMessage: 'We had trouble reaching your bookings. Please try again.',
  bookingsOpenDashboard: 'Open customer dashboard',
  viewAll: 'View all',
  retry: 'Try again',
  loadingTechnicians: 'Loading technicians…',
  loadingBookings: 'Loading your bookings…',
  bookingTechnicianRemoved: 'Technician no longer available',
  statusPending: 'Pending',
  statusConfirmed: 'Confirmed',
  statusInProgress: 'In progress',
  statusCompleted: 'Completed',
  statusCancelled: 'Cancelled',
  reviews: 'reviews',
  verified: 'Verified',
  categoryAutoBody: 'Auto Body Repair',
  categoryPainting: 'Automotive Painting',
  categoryElectrician: 'Auto Electrician',
  categoryMechanic: 'Car Mechanic',
  categoryHybridEv: 'Hybrid & EV Specialist',
  categoryWelding: 'Welding & Fabrication',
  categoryAutoBodyDescription: 'Collision, dents and panel restoration',
  categoryPaintingDescription: 'Resprays, touch-ups and refinishing',
  categoryElectricianDescription: 'Wiring, batteries and electronics',
  categoryMechanicDescription: 'Servicing, diagnostics and repairs',
  categoryHybridEvDescription: 'High-voltage systems and EV care',
  categoryWeldingDescription: 'Chassis work and custom fabrication',
} as const;

export type TranslationKey = keyof typeof en;

const ar: Record<TranslationKey, string> = {
  heroBadge: 'أوتوسكيل ماركت 2.0',
  heroTitle: 'عناية بخبرة لسيارتك،',
  heroTitleAccent: 'أينما كنت',
  heroSubtitle:
    'السوق الدولي الذي يربط أصحاب المركبات بفنيي سيارات موثوقين ومعتمدين — من صيانة الهيكل إلى السيارات الكهربائية.',
  searchLabel: 'ما الخدمة التي تحتاجها سيارتك؟',
  searchPlaceholder: 'مثال: إصلاح الفرامل، دهان، فحص بطارية سيارة كهربائية…',
  searchButton: 'بحث',
  languageToggle: 'English',
  categoriesTitle: 'تصفح حسب الخدمة',
  categoriesSubtitle: 'اعثر على الأخصائي المناسب لأي عمل',
  categoriesCta: 'استكشف',
  featuredTitle: 'فنيون مميزون',
  featuredSubtitle: 'أعلى الفنيين تقييمًا في المنصة',
  featuredEmptyTitle: 'لا يوجد فنيون مميزون بعد',
  featuredEmptyDescription: 'سيظهر الفنيون المعتمدون هنا عند انضمامهم إلى المنصة. تفضل بزيارتنا لاحقًا.',
  featuredErrorTitle: 'تعذر تحميل الفنيين',
  featuredErrorMessage: 'واجهنا مشكلة في الاتصال بالمنصة. حاول مرة أخرى.',
  bookingsTitle: 'الحجوزات القادمة',
  bookingsSubtitle: 'خدماتك المجدولة في لمحة',
  bookingsSignedOutTitle: 'سجّل الدخول لعرض حجوزاتك',
  bookingsSignedOutDescription: 'ستظهر مواعيد خدمتك القادمة هنا بعد تسجيل الدخول كعميل.',
  bookingsEmptyTitle: 'لا توجد حجوزات قادمة',
  bookingsEmptyDescription: 'عند حجز خدمة، ستظهر هنا.',
  bookingsErrorTitle: 'تعذر تحميل الحجوزات',
  bookingsErrorMessage: 'واجهنا مشكلة في الوصول إلى حجوزاتك. حاول مرة أخرى.',
  bookingsOpenDashboard: 'افتح لوحة العميل',
  viewAll: 'عرض الكل',
  retry: 'حاول مرة أخرى',
  loadingTechnicians: 'جارٍ تحميل الفنيين…',
  loadingBookings: 'جارٍ تحميل حجوزاتك…',
  bookingTechnicianRemoved: 'الفني غير متاح بعد الآن',
  statusPending: 'قيد الانتظار',
  statusConfirmed: 'مؤكد',
  statusInProgress: 'جارٍ العمل',
  statusCompleted: 'مكتمل',
  statusCancelled: 'ملغى',
  reviews: 'تقييمًا',
  verified: 'موثّق',
  categoryAutoBody: 'إصلاح هياكل السيارات',
  categoryPainting: 'دهان السيارات',
  categoryElectrician: 'كهربائي سيارات',
  categoryMechanic: 'ميكانيكي سيارات',
  categoryHybridEv: 'أخصائي السيارات الهجينة والكهربائية',
  categoryWelding: 'اللحام والتصنيع',
  categoryAutoBodyDescription: 'الاصطدام والأضرار وترميم اللوحات',
  categoryPaintingDescription: 'إعادة الدهان واللمسات والتشطيب',
  categoryElectricianDescription: 'الأسلاك والبطاريات والإلكترونيات',
  categoryMechanicDescription: 'الصيانة والتشخيص والإصلاح',
  categoryHybridEvDescription: 'أنظمة الجهد العالي والعناية بالسيارات الكهربائية',
  categoryWeldingDescription: 'أعمال الهيكل والتصنيع المخصص',
};

const dictionaries: Record<Language, Record<TranslationKey, string>> = { en, ar };

interface LanguageContextValue {
  lang: Language;
  dir: 'ltr' | 'rtl';
  t: (key: TranslationKey) => string;
  toggle: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('en');

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      t: (key) => dictionaries[lang][key],
      toggle: () => setLang((current) => (current === 'en' ? 'ar' : 'en')),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

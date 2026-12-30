import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type Language = 'en' | 'ar';

const en = {
  heroBadge: 'AutoSkill Market 2.0',
  footerTagline: 'A global marketplace connecting customers with skilled professionals across everyday services.',
  heroTitle: 'Skilled professionals for every job,',
  heroTitleAccent: 'wherever you are',
  heroSubtitle:
    'A global marketplace connecting customers with skilled, trusted service professionals across automotive, home, construction, technical and everyday services.',
  searchLabel: 'What service do you need?',
  searchPlaceholder: 'e.g. car repair, plumbing, electrical work, cleaning…',
  searchButton: 'Search',
  languageToggle: 'العربية',
  navDashboards: 'Dashboards',
  navCustomer: 'Customer',
  navTechnician: 'Technician',
  navAdmin: 'Admin',
  getStarted: 'Get started',
  footerCompany: 'Company',
  footerAbout: 'About',
  footerContact: 'Contact',
  copyright: 'All rights reserved.',
  categoriesTitle: 'Browse by service',
  categoriesSubtitle: 'Find the right specialist for any job',
  categoriesCta: 'Explore',
  featuredTitle: 'Featured professionals',
  featuredSubtitle: 'Trusted service professionals across the marketplace',
  featuredEmptyTitle: 'No featured professionals yet',
  featuredEmptyDescription: 'Verified professionals will appear here as they join the marketplace. Check back soon.',
  featuredSetupTitle: 'Professional directory is being set up',
  featuredSetupDescription: 'Professional profiles will appear here when the marketplace connection is configured. No sample profiles are shown.',
  featuredErrorTitle: 'Could not load professionals',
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
  loadingTechnicians: 'Loading professionals…',
  loadingBookings: 'Loading your bookings…',
  bookingTechnicianRemoved: 'Professional no longer available',
  statusPending: 'Pending',
  statusConfirmed: 'Confirmed',
  statusInProgress: 'In progress',
  statusCompleted: 'Completed',
  statusCancelled: 'Cancelled',
  reviews: 'reviews',
  verified: 'Verified',
  categoryAutomotive: 'Automotive Services',
  categoryHome: 'Home Services',
  categoryConstruction: 'Construction & Renovation',
  categoryIndustrial: 'Industrial & Technical',
  categoryCleaning: 'Cleaning & Maintenance',
  categoryIT: 'IT & Electronics',
  categoryTransport: 'Transport & Moving',
  categoryAutomotiveDescription: 'Mechanics, bodywork, painting and auto electrical',
  categoryHomeDescription: 'Plumbing, electrical, carpentry and appliance repair',
  categoryConstructionDescription: 'Masonry, tiling, roofing and renovation',
  categoryIndustrialDescription: 'Welding, fabrication and machinery maintenance',
  categoryCleaningDescription: 'Home and office cleaning, gardening and pest control',
  categoryITDescription: 'Computer, mobile, networking and electronics repair',
  categoryTransportDescription: 'Drivers, delivery, moving and vehicle transport',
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
  findTitle: 'Find a service',
  findSubtitle: 'Explore service categories and search for the work you need.',
  findPlaceholder: 'Search services or categories…',
  findAllCategories: 'All categories',
  findEmptyTitle: 'No matching categories found',
  findEmptyDescription: 'Try a different search term or browse all service categories.',
  findDirectoryNote: 'Professional listings will appear when the marketplace directory is connected. We never display sample profiles.',
} as const;

export type TranslationKey = keyof typeof en;

const ar: Record<TranslationKey, string> = {
  heroBadge: 'أوتوسكيل ماركت 2.0',
  footerTagline: 'سوق عالمي يربط العملاء بمقدمي خدمات مهرة في مختلف التخصصات والخدمات اليومية.',
  heroTitle: 'خبراء مهرة لكل مهمة،',
  heroTitleAccent: 'أينما كنت',
  heroSubtitle:
    'سوق عالمي يربط العملاء بمقدمي خدمات مهرة وموثوقين في مجالات السيارات والمنازل والبناء والخدمات التقنية والخدمات اليومية.',
  searchLabel: 'ما الخدمة التي تحتاجها؟',
  searchPlaceholder: 'مثال: إصلاح سيارة، سباكة، كهرباء، تنظيف…',
  searchButton: 'بحث',
  languageToggle: 'English',
  navDashboards: 'لوحات التحكم',
  navCustomer: 'العميل',
  navTechnician: 'مقدم الخدمة',
  navAdmin: 'المشرف',
  getStarted: 'ابدأ الآن',
  footerCompany: 'الشركة',
  footerAbout: 'من نحن',
  footerContact: 'اتصل بنا',
  copyright: 'جميع الحقوق محفوظة.',
  categoriesTitle: 'تصفح حسب الخدمة',
  categoriesSubtitle: 'اعثر على الأخصائي المناسب لأي عمل',
  categoriesCta: 'استكشف',
  featuredTitle: 'محترفون مميزون',
  featuredSubtitle: 'مقدمو خدمات موثوقون من مختلف التخصصات',
  featuredEmptyTitle: 'لا يوجد محترفون مميزون بعد',
  featuredEmptyDescription: 'سيظهر مقدمو الخدمات المعتمدون هنا عند انضمامهم إلى المنصة. تفضل بزيارتنا لاحقًا.',
  featuredSetupTitle: 'يجري إعداد دليل مقدمي الخدمات',
  featuredSetupDescription: 'ستظهر الملفات المهنية هنا بعد إعداد الاتصال بالمنصة. لا نعرض ملفات تجريبية أو وهمية.',
  featuredErrorTitle: 'تعذر تحميل المحترفين',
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
  loadingTechnicians: 'جارٍ تحميل المحترفين…',
  loadingBookings: 'جارٍ تحميل حجوزاتك…',
  bookingTechnicianRemoved: 'مقدم الخدمة غير متاح بعد الآن',
  statusPending: 'قيد الانتظار',
  statusConfirmed: 'مؤكد',
  statusInProgress: 'جارٍ العمل',
  statusCompleted: 'مكتمل',
  statusCancelled: 'ملغى',
  reviews: 'تقييمًا',
  verified: 'موثّق',
  categoryAutomotive: 'خدمات السيارات',
  categoryHome: 'خدمات المنازل',
  categoryConstruction: 'البناء والتجديد',
  categoryIndustrial: 'الخدمات الصناعية والتقنية',
  categoryCleaning: 'التنظيف والصيانة',
  categoryIT: 'تقنية المعلومات والإلكترونيات',
  categoryTransport: 'النقل والانتقال',
  categoryAutomotiveDescription: 'الميكانيكا والهيكل والدهان وكهرباء السيارات',
  categoryHomeDescription: 'السباكة والكهرباء والنجارة وإصلاح الأجهزة',
  categoryConstructionDescription: 'البناء وتركيب البلاط والأسقف والتجديد',
  categoryIndustrialDescription: 'اللحام والتصنيع وصيانة الآلات',
  categoryCleaningDescription: 'تنظيف المنازل والمكاتب والحدائق ومكافحة الآفات',
  categoryITDescription: 'إصلاح الحاسوب والهواتف والشبكات والإلكترونيات',
  categoryTransportDescription: 'السائقون والتوصيل ونقل الأثاث والمركبات',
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
  findTitle: 'ابحث عن خدمة',
  findSubtitle: 'استكشف فئات الخدمات وابحث عن العمل الذي تحتاجه.',
  findPlaceholder: 'ابحث عن خدمة أو فئة…',
  findAllCategories: 'جميع الفئات',
  findEmptyTitle: 'لم يتم العثور على فئات مطابقة',
  findEmptyDescription: 'جرّب كلمة بحث أخرى أو تصفح جميع فئات الخدمات.',
  findDirectoryNote: 'ستظهر قوائم مقدمي الخدمات بعد ربط دليل المنصة. لا نعرض ملفات تجريبية أو وهمية.',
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

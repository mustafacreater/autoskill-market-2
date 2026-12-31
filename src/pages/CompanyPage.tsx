import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ShieldCheck, Users, Wrench } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

type CompanyPageProps = { page: 'about' | 'contact' };

export function CompanyPage({ page }: CompanyPageProps) {
  const { lang, dir } = useLanguage();
  const ar = lang === 'ar';
  const about = page === 'about';

  const copy = about
    ? {
        eyebrow: ar ? 'عن المنصة' : 'About the marketplace',
        title: ar ? 'ربط المهارات بالفرص، في كل مكان.' : 'Connecting skills with opportunity, everywhere.',
        intro: ar
          ? 'أوتوسكيل ماركت منصة عالمية تهدف إلى تسهيل العثور على مقدمي الخدمات المهرة في مجالات السيارات والمنازل والبناء والتقنية والخدمات اليومية.'
          : 'AutoSkill Market is a global services marketplace built to make it easier to find skilled professionals across automotive, home, construction, technical and everyday services.',
        section: ar ? 'ما الذي نعمل على بنائه؟' : 'What we are building',
        items: [
          { icon: Users, title: ar ? 'سوق للجميع' : 'A marketplace for many trades', body: ar ? 'مساحة تجمع العملاء ومقدمي الخدمات من تخصصات متعددة.' : 'One place for customers and professionals across multiple service categories.' },
          { icon: ShieldCheck, title: ar ? 'وضوح وثقة' : 'Clarity and trust', body: ar ? 'نعمل على توفير معلومات واضحة عن مقدمي الخدمات ومراجعة التوثيق قبل تفعيل الميزات المرتبطة به.' : 'We aim to make professional information clear and handle verification carefully before enabling related features.' },
          { icon: Compass, title: ar ? 'تجربة سهلة' : 'A straightforward experience', body: ar ? 'تصفح الفئات وابحث عن نوع الخدمة التي تحتاجها.' : 'Browse categories and look for the kind of service you need.' },
        ],
        note: ar ? 'المنصة قيد التطوير. بعض الميزات، مثل الحجز والمراسلة والدفع، لم يتم تفعيلها بعد.' : 'The marketplace is still being developed. Some features, including booking, messaging and payments, are not enabled yet.',
        cta: ar ? 'استكشف الخدمات' : 'Explore services',
      }
    : {
        eyebrow: ar ? 'تواصل معنا' : 'Contact',
        title: ar ? 'نحن نعمل على تجهيز قنوات الدعم.' : 'We are preparing our support channels.',
        intro: ar
          ? 'نريد أن يكون التواصل مع فريق أوتوسكيل ماركت واضحًا وسهلًا. لم يتم نشر قناة دعم مباشرة أو نموذج تواصل موثّق بعد.'
          : 'We want it to be straightforward to reach the AutoSkill Market team. A verified direct support channel or contact form has not been published yet.',
        section: ar ? 'ما الذي يمكنك فعله الآن؟' : 'What you can do right now',
        items: [
          { icon: Compass, title: ar ? 'تصفح الخدمات' : 'Explore services', body: ar ? 'استعرض الفئات المتاحة لمعرفة أنواع الخدمات التي تغطيها المنصة.' : 'Browse the available categories to see the types of services covered by the marketplace.' },
          { icon: Users, title: ar ? 'انضم إلى المنصة' : 'Join the marketplace', body: ar ? 'يمكنك إنشاء حساب عميل أو مقدم خدمة من صفحة التسجيل.' : 'You can create a customer or professional account from the registration page.' },
          { icon: Wrench, title: ar ? 'تابع التطوير' : 'Feature availability', body: ar ? 'قد لا تكون جميع إجراءات الحساب والحجز متاحة حتى الآن.' : 'Not all account and booking actions are available yet.' },
        ],
        note: ar ? 'لن نعرض عنوان بريد إلكتروني أو رقم هاتف غير موثّق. ستتم إضافة تفاصيل التواصل هنا بعد اعتمادها.' : 'We will not display an unverified email address or phone number. Contact details will be added here once they are confirmed.',
        cta: ar ? 'تصفح الفئات' : 'Browse categories',
      };

  return (
    <section dir={dir} className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,150,255,0.16),transparent_58%)]" />
      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-electric-400">{copy.eyebrow}</p>
        <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl">{copy.title}</h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-navy-100 sm:text-lg">{copy.intro}</p>
        <div className="mt-14">
          <h2 className="text-2xl font-semibold text-white">{copy.section}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {copy.items.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                  <Icon className="h-6 w-6 text-electric-400" aria-hidden />
                  <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-navy-200">{item.body}</p>
                </article>
              );
            })}
          </div>
        </div>
        <p className="mt-8 rounded-xl border border-electric-500/20 bg-electric-500/5 p-4 text-sm leading-7 text-navy-100">{copy.note}</p>
        <Link to="/find" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-electric-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-electric-600">
          {copy.cta}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

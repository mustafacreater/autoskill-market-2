import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Users, Wrench } from 'lucide-react';
import { Button } from '../components/ui/Button';

const roles = [
  {
    icon: Users,
    title: 'For customers',
    description:
      'Find qualified automotive technicians and manage your service requests in one place.',
    link: { to: '/dashboard/customer', label: 'Open customer dashboard' },
  },
  {
    icon: Wrench,
    title: 'For technicians',
    description: 'Showcase your skills, receive job requests, and grow your service business.',
    link: { to: '/dashboard/technician', label: 'Open technician dashboard' },
  },
  {
    icon: ShieldCheck,
    title: 'For administrators',
    description: 'Oversee the marketplace, review activity, and keep the platform healthy.',
    link: { to: '/dashboard/admin', label: 'Open admin dashboard' },
  },
];

export function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,150,255,0.18),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-7.5xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
          <p className="animate-fade-in text-sm font-semibold uppercase tracking-widest text-electric-400">
            AutoSkill Market 2.0
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl animate-fade-in text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Connecting customers with<span className="text-electric-400"> automotive experts</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl animate-fade-in text-base leading-relaxed text-navy-100 sm:text-lg">
            A professional global marketplace where vehicle owners meet skilled automotive
            technicians — built for trust, quality, and speed.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/coming-soon" className="w-full sm:w-auto">
              <Button fullWidth className="sm:w-auto">
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </Link>
            <Link to="/coming-soon" className="w-full sm:w-auto">
              <Button variant="secondary" fullWidth className="sm:w-auto">
                Learn more
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7.5xl px-4 pb-20 sm:px-6 lg:px-8" aria-label="Platform roles">
        <div className="grid gap-5 md:grid-cols-3">
          {roles.map((role) => (
            <div
              key={role.title}
              className="group rounded-xl border border-white/10 bg-navy-900/60 p-6 transition-colors hover:border-electric-500/40"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-electric-500/15 ring-1 ring-inset ring-electric-500/30">
                <role.icon className="h-5 w-5 text-electric-400" aria-hidden />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-white">{role.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-200">{role.description}</p>
              <Link
                to={role.link.to}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-electric-400 transition-colors hover:text-electric-300"
              >
                {role.link.label}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

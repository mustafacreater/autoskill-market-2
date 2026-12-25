import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';

interface LogoProps {
  to?: string;
}

export function Logo({ to = '/' }: LogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5" aria-label="AutoSkill Market home">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric-500 shadow-sm shadow-electric-900/50">
        <Wrench className="h-5 w-5 text-white" aria-hidden />
      </span>
      <span className="text-base font-bold tracking-tight text-white">
        AutoSkill<span className="text-electric-400"> Market</span>
      </span>
    </Link>
  );
}

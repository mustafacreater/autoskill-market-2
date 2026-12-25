type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/5 text-navy-200 ring-white/15',
  info: 'bg-electric-500/10 text-electric-300 ring-electric-500/30',
  success: 'bg-success-500/10 text-success-500 ring-success-500/30',
  warning: 'bg-warning-500/10 text-warning-500 ring-warning-500/30',
  error: 'bg-error-500/10 text-error-500 ring-error-500/30',
};

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

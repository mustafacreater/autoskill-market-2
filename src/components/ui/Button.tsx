export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-electric-500 text-white hover:bg-electric-600 focus-visible:outline-electric-400 shadow-sm shadow-electric-900/40',
  secondary:
    'bg-white/5 text-slate-100 ring-1 ring-inset ring-white/15 hover:bg-white/10 hover:ring-white/25',
  ghost: 'text-slate-200 hover:bg-white/5 hover:text-white',
  danger:
    'bg-error-600 text-white hover:bg-error-700 focus-visible:outline-error-500',
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
        variantClasses[variant]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

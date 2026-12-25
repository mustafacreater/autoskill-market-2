interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-navy-900/60 p-5 shadow-sm sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

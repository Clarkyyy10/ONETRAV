interface CardProps {
  children: React.ReactNode;
  className?: string;
  /** Kept for API compatibility; Sakay cards are a single heavy-outlined plate. */
  bezel?: boolean;
}

/** Surface card: heavy ink outline with a hard offset shadow (signboard plate). */
export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-card bg-surface p-5 ring-2 ring-line shadow-soft-md ${className}`}
    >
      {children}
    </div>
  );
}

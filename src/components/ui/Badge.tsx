import type { TripStatus } from "@/lib/mock";

type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

/* Rubber-stamp look: outlined in its own color. */
const toneClasses: Record<Tone, string> = {
  neutral: "bg-surface text-text-secondary border-text-secondary",
  accent: "bg-accent-soft text-accent border-accent",
  success: "bg-success-soft text-success border-success",
  warning: "bg-warning-soft text-warning border-warning",
  danger: "bg-danger-soft text-danger border-danger",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border-2 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const statusTone: Record<TripStatus, Tone> = {
  Planning: "neutral",
  Funding: "accent",
  Ready: "success",
  Ongoing: "success",
  Completed: "neutral",
  Cancelled: "danger",
};

export function StatusBadge({ status }: { status: TripStatus }) {
  const tone = statusTone[status];
  return (
    <Badge tone={tone}>
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full bg-current opacity-70"
      />
      {status}
    </Badge>
  );
}

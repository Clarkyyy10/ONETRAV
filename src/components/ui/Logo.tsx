/**
 * ONETRAVEL mark: two overlapping rings ("together") on a sun-yellow
 * plate with a heavy ink outline, matching the Sakay signboard style.
 */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[0.6rem] border-[2.5px] border-line bg-sun text-on-sun ${className}`}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[62%] w-[62%]"
        stroke="currentColor"
        strokeWidth={2.4}
      >
        <circle cx="9" cy="12" r="5.2" />
        <circle cx="15" cy="12" r="5.2" />
      </svg>
    </span>
  );
}

export function CreditProgress({
  percent,
  className,
}: {
  percent: number;
  className: string;
}) {
  const bounded = Math.min(100, Math.max(0, percent));

  return (
    <div
      role="progressbar"
      aria-label="Utilização do crédito"
      aria-valuenow={bounded}
      className={`rounded-pill bg-white/8 ${className}`}
    >
      <div
        className="rounded-pill shadow-glow-credit duration-progress-v2 ease-standard h-full bg-(image:--gradient-energy-fill) transition-[width]"
        style={{ width: `${bounded}%` }}
      />
    </div>
  );
}

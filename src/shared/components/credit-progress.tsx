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
      className={`rounded-pill bg-progress-track ${className}`}
    >
      <div
        className="rounded-pill bg-primary duration-progress h-full transition-[width]"
        style={{ width: `${bounded}%` }}
      />
    </div>
  );
}

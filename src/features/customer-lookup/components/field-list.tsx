import type { ReactNode } from "react";

export type Field = readonly [label: string, value: ReactNode];

/** Label and value pairs as a description list in a responsive grid. */
export function FieldList({
  fields,
  className,
}: {
  fields: readonly Field[];
  /** Grid columns and spacing for the place where the list is shown. */
  className: string;
}) {
  return (
    <dl className={`grid gap-x-4 text-sm ${className}`}>
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-text-secondary">{label}</dt>
          <dd className="font-semibold wrap-anywhere tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

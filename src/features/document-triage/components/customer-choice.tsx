import { useId } from "react";

import { Button, StatusBadge } from "@/shared/components/workspace-controls";
import { formatCnpj } from "@/shared/lib/cnpj";

import type { DocumentCustomerOption } from "../types/document";
import { sectionTitle } from "./triage-styles";

/** The person chooses the customer among the options (F18, US-018). */
export function CustomerChoice({
  options,
  choosing,
  onChoose,
}: {
  options: DocumentCustomerOption[];
  /** The code being saved, if any. */
  choosing: string | undefined;
  onChoose: (code: string) => void;
}) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="grid gap-3">
      <h3 id={titleId} className={sectionTitle}>
        Escolha o cliente
      </h3>
      <ul className="grid gap-3">
        {options.map((option) => (
          <li
            key={option.code}
            className="border-hairline rounded-control-v2 grid gap-2 border p-3"
          >
            <p className="font-semibold wrap-anywhere">{option.legalName}</p>
            <p className="text-text-secondary flex flex-wrap gap-x-4 text-sm">
              <span>{formatCnpj(option.cnpj)}</span>
              <span>{option.code}</span>
            </p>
            <p className="text-sm">{option.motivo}</p>
            {option.outsidePortfolio && (
              <div>
                <StatusBadge label="Fora da sua carteira" tone="warning" />
              </div>
            )}
            <div>
              <Button
                variant="secondary"
                ariaLabel={`Escolher cliente ${option.code}`}
                busy={choosing === option.code}
                disabled={choosing !== undefined}
                onClick={() => onChoose(option.code)}
              >
                Escolher
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

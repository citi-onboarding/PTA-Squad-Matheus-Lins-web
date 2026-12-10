import { useState } from "react";

import { Button, Input } from "@/shared/components/workspace-controls";

import {
  addDays,
  formatCivilDate,
  maskBrazilianDate,
  mondayOf,
  parseBrazilianDate,
} from "../lib/dashboard-view";

/**
 * "Semana anterior", "Próxima semana" (up to the current week), and a
 * dd/mm/yyyy field, whatever the browser's language, for the week of any day
 * up to today (dashboard-brazilian-date design D1). It does not depend on the
 * week's answer, so it stays, with the focus, while a week loads.
 */
export function WeekNavigation({
  chosenDay,
  today,
  onWeek,
}: {
  /** The day in the address, or today. */
  chosenDay: string;
  today: string;
  onWeek: (day: string) => void;
}) {
  const monday = mondayOf(chosenDay);
  // What is being typed; the week changes only on a complete, valid date.
  const [draft, setDraft] = useState(() => formatCivilDate(chosenDay));
  // A week chosen by a button or the address starts the field from it again
  // (dashboard-brazilian-date D3).
  const [shownDay, setShownDay] = useState(chosenDay);
  if (shownDay !== chosenDay) {
    setShownDay(chosenDay);
    setDraft(formatCivilDate(chosenDay));
  }
  return (
    <div className="flex min-w-0 flex-wrap items-end gap-3">
      <Button variant="secondary" onClick={() => onWeek(addDays(monday, -7))}>
        Semana anterior
      </Button>
      <Button
        variant="secondary"
        disabled={addDays(monday, 6) >= today}
        onClick={() => onWeek(addDays(monday, 7))}
      >
        Próxima semana
      </Button>
      <div className="w-full min-w-0 sm:w-52">
        <Input
          label="Escolher semana"
          placeholder="dd/mm/aaaa"
          inputMode="numeric"
          maxLength={10}
          value={draft}
          error={draftError(draft, today)}
          onChange={(value) => {
            const typed = maskBrazilianDate(value);
            setDraft(typed);
            const day = parseBrazilianDate(typed);
            if (day && day <= today) onWeek(day);
          }}
        />
      </div>
    </div>
  );
}

/** Only a complete date gets a message (dashboard-brazilian-date D2). */
function draftError(draft: string, today: string): string | undefined {
  if (draft.length < 10) return undefined;
  const day = parseBrazilianDate(draft);
  if (!day) return "Data inválida.";
  if (day > today) return "Escolha uma data até hoje.";
  return undefined;
}

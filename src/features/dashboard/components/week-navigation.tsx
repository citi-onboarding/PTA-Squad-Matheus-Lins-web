import { useState } from "react";

import { Button, Input } from "@/shared/components/workspace-controls";

import { addDays, isCivilDate } from "../lib/dashboard-view";

/**
 * "Semana anterior", "Próxima semana" (up to the current week), and a date
 * field for the week of any day up to today (design D2).
 */
export function WeekNavigation({
  weekStart,
  weekEnd,
  chosenDay,
  today,
  onWeek,
}: {
  weekStart: string;
  weekEnd: string;
  /** The day in the address, or today. */
  chosenDay: string;
  today: string;
  onWeek: (day: string) => void;
}) {
  // What is being typed; the week changes only on a complete, valid date.
  const [draft, setDraft] = useState(chosenDay);
  return (
    <div className="flex min-w-0 flex-wrap items-end gap-3">
      <Button
        variant="secondary"
        onClick={() => onWeek(addDays(weekStart, -7))}
      >
        Semana anterior
      </Button>
      <Button
        variant="secondary"
        disabled={weekEnd >= today}
        onClick={() => onWeek(addDays(weekStart, 7))}
      >
        Próxima semana
      </Button>
      <div className="w-full min-w-0 sm:w-52">
        <Input
          label="Escolher semana"
          type="date"
          value={draft}
          max={today}
          onChange={(value) => {
            setDraft(value);
            if (isCivilDate(value) && value <= today) onWeek(value);
          }}
        />
      </div>
    </div>
  );
}

import { useState } from "react";

import { Button, Input } from "@/shared/components/workspace-controls";

import { addDays, isCivilDate, mondayOf } from "../lib/dashboard-view";

/**
 * "Semana anterior", "Próxima semana" (up to the current week), and a date
 * field for the week of any day up to today (design D2). It does not depend
 * on the week's answer, so it stays, with the focus, while a week loads.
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
  const [draft, setDraft] = useState(chosenDay);
  // A week chosen by a button starts the date field from it again.
  const [shownDay, setShownDay] = useState(chosenDay);
  if (shownDay !== chosenDay) {
    setShownDay(chosenDay);
    setDraft(chosenDay);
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
          type="date"
          value={draft}
          max={today}
          onChange={(value) => {
            setDraft(value);
            if (isTypedDate(value) && value <= today) onWeek(value);
          }}
        />
      </div>
    </div>
  );
}

/**
 * A complete date: the native field reports each keystroke of the year
 * (0002, 0020, 0202…), so a year below 1000 is still being typed.
 */
function isTypedDate(value: string): boolean {
  return isCivilDate(value) && !value.startsWith("0");
}

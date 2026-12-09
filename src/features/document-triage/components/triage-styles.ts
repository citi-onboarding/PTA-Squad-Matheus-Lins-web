import { glass } from "@/shared/components/record-styles";

/** The glass block of the triage screens (DESIGN.md "glass-card"). */
export const surface = `rounded-card-v2 border-hairline shadow-card grid min-w-0 gap-4 border px-4.5 py-4 sm:p-5 ${glass}`;

/** A section title inside a block. */
export const sectionTitle = "font-heading text-lg font-semibold";

/** A link shown as an action, at least 44 px tall. */
export const actionLink =
  "text-primary inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

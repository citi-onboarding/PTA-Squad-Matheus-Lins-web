import { z } from "zod";

/** An account offered on the sign-in for a presentation (MR2-10). */
export type DemoAccount = { name: string; email: string; label: string };

/** Each role in Portuguese, as the presentation list names it. */
const ROLE_LABEL = {
  SELLER: "vendedor",
  MANAGER: "gerente",
  FINANCE: "financeiro",
  ADMIN: "administrador",
} as const;

const entrySchema = z.tuple([
  z.string().trim().min(1),
  z.email(),
  z.enum(Object.keys(ROLE_LABEL) as [keyof typeof ROLE_LABEL]),
]);

/**
 * Reads `name|e-mail|role` entries separated by `;`, in order, skipping
 * malformed ones. Nothing here ever holds a password.
 */
export function parseDemoAccounts(raw: string | undefined): DemoAccount[] {
  return (raw ?? "").split(";").flatMap((entry) => {
    const parsed = entrySchema.safeParse(
      entry.split("|").map((field) => field.trim()),
    );
    if (!parsed.success) return [];
    const [name, email, role] = parsed.data;
    return [{ name, email, label: `${name} (${ROLE_LABEL[role]})` }];
  });
}

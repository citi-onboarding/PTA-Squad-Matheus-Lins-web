import type { AuthUser, Role } from "@/features/auth/types/auth";

import { initials } from "./role-label";

/** Literal class names, so Tailwind generates each role colour. */
const roleFill: Record<Role, string> = {
  SELLER: "bg-role-seller",
  MANAGER: "bg-role-manager",
  FINANCE: "bg-role-finance",
  ADMIN: "bg-role-admin",
};

/**
 * The user's initials in a circle filled with the role colour (DESIGN.md v2,
 * role tag + avatar). Decorative: the name is always written next to it.
 */
export function Avatar({
  user,
  className = "size-9 text-sm",
}: {
  user: AuthUser;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-avatar=""
      className={`text-canvas grid shrink-0 place-items-center rounded-full font-extrabold ${roleFill[user.role]} ${className}`}
    >
      {initials(user.name)}
    </span>
  );
}

import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { roleSchema } from "@/shared/lib/auth/role";
import type { Role } from "@/shared/lib/auth/role";

const userAccountSchema = z.strictObject({
  id: z.number().int(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  sellerCode: z.string().nullable(),
  /** False for a deactivated account (task #28). */
  active: z.boolean(),
});

const userAccountListSchema = z.strictObject({
  items: z.array(userAccountSchema),
});

export type UserAccount = z.infer<typeof userAccountSchema>;

/** The "Situação" filter of the list, as `GET /users?status=`. */
export type AccountStatus = "all" | "active" | "inactive";

export type CreateAccount = {
  name: string;
  email: string;
  role: Role;
  sellerCode?: string;
  password: string;
};

export type UpdateAccount = Partial<CreateAccount & { active: boolean }>;

export async function listUserAccounts(
  client: ApiClient,
  status: AccountStatus,
  signal: AbortSignal,
) {
  const { items } = await client.request("users", {
    schema: userAccountListSchema,
    params: { status },
    signal,
  });
  return items;
}

export function createUserAccount(client: ApiClient, body: CreateAccount) {
  return client.request("users", {
    method: "POST",
    schema: userAccountSchema,
    body,
  });
}

export function updateUserAccount(
  client: ApiClient,
  id: number,
  body: UpdateAccount,
) {
  return client.request(`users/${id}`, {
    method: "PATCH",
    schema: userAccountSchema,
    body,
  });
}

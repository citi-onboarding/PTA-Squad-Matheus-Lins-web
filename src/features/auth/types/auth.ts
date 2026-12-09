import { z } from "zod";

import { roleSchema } from "@/shared/lib/auth/role";

export type { Role } from "@/shared/lib/auth/role";

export const authUserSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: authUserSchema,
});

export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export type Credentials = {
  email: string;
  password: string;
};

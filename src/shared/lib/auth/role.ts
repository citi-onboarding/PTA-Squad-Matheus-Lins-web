import { z } from "zod";

export const roleSchema = z.enum(["SELLER", "MANAGER", "FINANCE", "ADMIN"]);

export type Role = z.infer<typeof roleSchema>;

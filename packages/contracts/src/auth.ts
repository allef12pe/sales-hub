import { z } from "zod";

export const UserRoleSchema = z.enum(["admin", "gestor", "closer", "sdr"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().nullable(),
  role: UserRoleSchema,
  avatarUrl: z.string().url().nullable(),
});
export type User = z.infer<typeof UserSchema>;

export const LoginCallbackInputSchema = z.object({
  supabaseAccessToken: z.string().min(1),
});
export type LoginCallbackInput = z.infer<typeof LoginCallbackInputSchema>;

export const LoginResponseSchema = z.object({
  user: UserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const MeResponseSchema = UserSchema;
export type MeResponse = z.infer<typeof MeResponseSchema>;

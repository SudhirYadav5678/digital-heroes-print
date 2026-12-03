import type { UserRole } from "../auth/auth.types.js";
export interface AdminUserPatch {
  isActive?: boolean;
  role?: UserRole;
}

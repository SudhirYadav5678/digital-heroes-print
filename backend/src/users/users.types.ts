import type { UserRole } from "../auth/auth.types";
export interface AdminUserPatch {
  isActive?: boolean;
  role?: UserRole;
}

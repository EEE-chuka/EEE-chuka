export type PlatformRole =
  | "USER"
  | "ADMIN"
  | "SUPER_ADMIN";

export type OrganizationRole =
  | "STUDENT"
  | "CLASS_REP"
  | "CLUB_LEADER"
  | "TREASURER";

export interface AuthUser {
  id: string;
  name: string;
  email?: string | null;
  platformRole: PlatformRole;
  organizationRoles: OrganizationRole[];
  studentProfile?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface LoginResponse {
  token: string;
}
export interface StudentOnboardingResponse {
  token: string;
  user: AuthUser & {
    studentProfile: unknown;
  };
}
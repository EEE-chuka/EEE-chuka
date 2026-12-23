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

  studentProfile?: {
    eligibleStudent?: {
      id?: string;
      name?: string;
      registrationNumber?: string;
      classList?: {
        id: string;
        yearOfStudy?: number;
        semester?: number;
        programme?: {
          id?: string;
          name?: string;
          code?: string;
        } | null;
        academicYear?: {
          id?: string;
          name?: string;
          startYear?: number;
          endYear?: number;
        } | null;
      } | null;
    } | null;
  } | null;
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
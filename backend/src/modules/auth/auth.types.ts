import { Request } from "express";

export type PlatformRole =
  | "USER"
  | "ADMIN"
  | "SUPER_ADMIN";

export type OrganizationRole =
  | "STUDENT"
  | "CLASS_REP"
  | "CLUB_LEADER"
  | "TREASURER";

export interface AuthenticatedUser {
  id: string;
  platformRole: PlatformRole;
  organizationRoles: OrganizationRole[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
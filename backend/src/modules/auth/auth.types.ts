
import { Request } from "express";
import type { ClassAssistantPermission } from "../../generated/prisma/client";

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

export interface ClassAccessContext {
  classListId: string;
  isSuperAdmin: boolean;
  isMainRepresentative: boolean;
  isAssistant: boolean;
  permissions: ClassAssistantPermission[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  classAccess?: ClassAccessContext;
}

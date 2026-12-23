
type AuthenticatedUser = {
  platformRole: "USER" | "ADMIN" | "SUPER_ADMIN";
  organizationRoles: string[];
};

function getRequestedDestination(): string | null {
  const params = new URLSearchParams(window.location.search);
  const next = params.get("next");

  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return null;
  }

  return next;
}

export async function getPostAuthDestination(): Promise<string> {
  const userResponse = await fetch("/api/auth/me", {
    method: "GET",
    cache: "no-store",
  });

  const userData = await userResponse.json();

  if (!userResponse.ok || !userData.success || !userData.data) {
    throw new Error(
      userData.message || "Unable to retrieve your account information."
    );
  }

  const user = userData.data as AuthenticatedUser;

  const platformRole = user.platformRole;
  const organizationRoles = Array.isArray(user.organizationRoles)
    ? user.organizationRoles
    : [];

  if (platformRole === "SUPER_ADMIN") {
    return "/super-admin/dashboard";
  }

  if (platformRole === "ADMIN") {
    return "/";
  }

  // Check class access before honoring a requested destination.
  // This recognizes both main Class Reps and appointed assistants.
  const classResponse = await fetch("/api/academics/my-class", {
    method: "GET",
    cache: "no-store",
  });

  const classData = await classResponse.json();

  if (classResponse.ok && classData.success && classData.data) {
    return "/class-rep/dashboard";
  }

  if (organizationRoles.includes("CLASS_REP")) {
    return "/class-rep/register";
  }

  // Honor explicit destinations for users without class access.
  const requestedDestination = getRequestedDestination();

  if (requestedDestination) {
    return requestedDestination;
  }

  return "/student/dashboard";
}

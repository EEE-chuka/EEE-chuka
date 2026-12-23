
import type { AuthUser } from "@/features/auth/types";
import { getMyClass } from "@/features/class-rep/api";

export async function getAcademicClassId(
  user: AuthUser | null,
): Promise<string | null> {
  // First, use the class already provided by the authenticated profile.
  const profileClassId =
    user?.studentProfile?.eligibleStudent?.classList?.id;

  if (profileClassId) {
    return profileClassId;
  }

  // If the profile has no class, try the user's assigned class.
  // This is useful for class representatives whose class may not
  // be included in their student profile.
  const classList = await getMyClass();

  return classList?.id ?? null;
}

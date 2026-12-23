
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { HeroSlideManager } from "@/features/homepage/hero-slide-manager";

export default function SuperAdminHeroSlidesPage() {
  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Homepage Hero Management"
      description="Manage the slides displayed on the public homepage"
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-[1500px]">
        <HeroSlideManager />
      </div>
    </DashboardShell>
  );
}
import DepartmentPage from "@/features/academics/department-page";

interface DepartmentRouteProps {
  params: Promise<{
    departmentId: string;
  }>;
}

export default async function Page({
  params,
}: DepartmentRouteProps) {
  const { departmentId } = await params;

  return <DepartmentPage departmentId={departmentId} />;
}
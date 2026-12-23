import { getDepartments } from "@/features/academics/api";
import { DepartmentsTable } from "@/features/academics/components/departments-table";

export default async function DepartmentsPage() {
  const departments = await getDepartments();

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-medium text-blue-600">Academics</p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
            Departments
          </h1>

          <p className="mt-2 text-gray-600">
            View the academic departments available in Engineering Hub.
          </p>
        </div>

        <DepartmentsTable departments={departments} />
      </div>
    </main>
  );
}
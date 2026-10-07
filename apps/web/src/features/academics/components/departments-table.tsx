import type { Department } from "../types";

interface DepartmentsTableProps {
  departments: Department[];
}

export function DepartmentsTable({
  departments,
}: DepartmentsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <table className="w-full">
        <thead className="border-b border-gray-200 bg-gray-50">
          <tr>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Department
            </th>

            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Code
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-200">
          {departments.map((department) => (
            <tr key={department.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 text-sm text-gray-900">
                {department.name}
              </td>

              <td className="px-6 py-4 text-sm font-medium text-gray-700">
                {department.code}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
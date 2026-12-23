import { apiClient } from "@/lib/api/client";

import type { AcademicYear, ApiResponse, Department, Programme } from "./types";

export async function getDepartments(): Promise<Department[]> {
  const response = await apiClient<ApiResponse<Department[]>>(
    "/academics/departments",
  );

  return response.data;
}

export async function getProgrammes(): Promise<Programme[]> {
  const response = await apiClient<ApiResponse<Programme[]>>(
    "/academics/programmes",
  );

  return response.data;
}

export async function getAcademicYears(): Promise<AcademicYear[]> {
  const response = await apiClient<ApiResponse<AcademicYear[]>>(
    "/academics/academic-years",
  );

  return response.data;
}

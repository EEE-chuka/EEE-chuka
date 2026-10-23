import { apiClient } from "@/lib/api/client";

import type { ApiResponse } from "@/features/auth/types";

export interface Unit {
  id: string;
  code: string;
  name: string;
  programmeId: string;
  yearOfStudy: number;
  semester: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUnitInput {
  code: string;
  name: string;
  programmeId: string;
  yearOfStudy: number;
  semester: number;
}

export interface UpdateUnitInput {
  code?: string;
  name?: string;
}

export async function getClassUnits(classListId: string): Promise<Unit[]> {
  const response = await apiClient<ApiResponse<Unit[]>>(
    `/units/class/${encodeURIComponent(classListId)}`,
  );

  return response.data;
}

export async function getMyUnits(): Promise<Unit[]> {
  const response = await apiClient<ApiResponse<Unit[]>>("/units/my-units");

  if (response.success === false || !Array.isArray(response.data)) {
    throw new Error("Unable to load your allocated units.");
  }

  return response.data;
}

export async function createUnit(
  classListId: string,
  input: CreateUnitInput,
): Promise<Unit> {
  const response = await apiClient<ApiResponse<Unit>>(
    `/units/class/${encodeURIComponent(classListId)}`,
    {
      method: "POST",
      body: JSON.stringify({
        code: input.code.trim(),
        name: input.name.trim(),
      }),
    },
  );

  return response.data;
}

export async function updateUnit(
  classListId: string,
  unitId: string,
  input: UpdateUnitInput,
): Promise<Unit> {
  const response = await apiClient<ApiResponse<Unit>>(
    `/units/class/${encodeURIComponent(classListId)}/${encodeURIComponent(unitId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );

  return response.data;
}

export async function deleteUnit(
  classListId: string,
  unitId: string,
): Promise<void> {
  await apiClient<ApiResponse<unknown>>(
    `/units/class/${encodeURIComponent(classListId)}/${encodeURIComponent(unitId)}`,
    {
      method: "DELETE",
    },
  );
}

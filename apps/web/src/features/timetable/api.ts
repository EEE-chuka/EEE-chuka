
import { apiClient } from "@/lib/api/client";

import type {
  ApiMessageResponse,
  ApiResponse,
  CreateTimetableEntryInput,
  TimetableEntry,
  UpdateTimetableEntryInput,
} from "./types";

export async function getTodayTimetable(): Promise<TimetableEntry[]> {
  const response = await apiClient<ApiResponse<TimetableEntry[]>>(
    "/timetable/today"
  );

  return response.data;
}

export async function getClassTimetable(
  classListId: string
): Promise<TimetableEntry[]> {
  const response = await apiClient<ApiResponse<TimetableEntry[]>>(
    `/timetable/class/${encodeURIComponent(classListId)}`
  );

  return response.data;
}

export async function getTimetableEntry(
  entryId: string
): Promise<TimetableEntry> {
  const response = await apiClient<ApiResponse<TimetableEntry>>(
    `/timetable/${encodeURIComponent(entryId)}`
  );

  return response.data;
}

export async function createTimetableEntry(
  input: CreateTimetableEntryInput
): Promise<TimetableEntry> {
  const response = await apiClient<ApiResponse<TimetableEntry>>(
    "/timetable",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );

  return response.data;
}

export async function updateTimetableEntry(
  entryId: string,
  input: UpdateTimetableEntryInput
): Promise<TimetableEntry> {
  const response = await apiClient<ApiResponse<TimetableEntry>>(
    `/timetable/${encodeURIComponent(entryId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );

  return response.data;
}

export async function deleteTimetableEntry(
  entryId: string
): Promise<void> {
  await apiClient<ApiMessageResponse>(
    `/timetable/${encodeURIComponent(entryId)}`,
    {
      method: "DELETE",
    }
  );
}

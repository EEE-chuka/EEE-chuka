
import { apiClient } from "@/lib/api/client";

import type {
  ApiMessageResponse,
  ApiResponse,
  CreateExamEntryInput,
  ExamEntry,
  UpdateExamEntryInput,
} from "./types";

export async function getTodayExams(): Promise<ExamEntry[]> {
  const response = await apiClient<ApiResponse<ExamEntry[]>>(
    "/timetable/exams/today",
  );

  return response.data;
}

export async function getClassExamTimetable(
  classListId: string,
): Promise<ExamEntry[]> {
  const response = await apiClient<ApiResponse<ExamEntry[]>>(
    `/timetable/exams/class/${encodeURIComponent(classListId)}`,
  );

  return response.data;
}

export async function getExamEntry(examId: string): Promise<ExamEntry> {
  const response = await apiClient<ApiResponse<ExamEntry>>(
    `/timetable/exams/${encodeURIComponent(examId)}`,
  );

  return response.data;
}

export async function createExamEntry(
  input: CreateExamEntryInput,
): Promise<ExamEntry> {
  const response = await apiClient<ApiResponse<ExamEntry>>(
    "/timetable/exams",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );

  return response.data;
}

export async function updateExamEntry(
  examId: string,
  input: UpdateExamEntryInput,
): Promise<ExamEntry> {
  const response = await apiClient<ApiResponse<ExamEntry>>(
    `/timetable/exams/${encodeURIComponent(examId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );

  return response.data;
}

export async function deleteExamEntry(examId: string): Promise<void> {
  await apiClient<ApiMessageResponse>(
    `/timetable/exams/${encodeURIComponent(examId)}`,
    {
      method: "DELETE",
    },
  );
}

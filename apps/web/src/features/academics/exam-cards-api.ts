import { apiClient } from "@/lib/api/client";

export type ExamCardStatus = "SUBMITTED" | "PROCESSED";

export interface ExamCard {
  id: string;
  fileName: string;
  status: ExamCardStatus;
  uploadedAt: string;
  classListId?: string;

  student?: {
    id?: string;
    name?: string;
    registrationNumber?: string;
  };

  classList?: {
    id: string;
    programme?: { name: string };
    academicYear?: { name: string };
  };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ExamCardDownload {
  downloadUrl: string;
  expiresIn: number;
}

export async function getMyExamCards(): Promise<ExamCard[]> {
  const response = await apiClient<ApiResponse<ExamCard[]>>("/exam-cards/my");

  if (!response.success || !Array.isArray(response.data)) {
    throw new Error("Unable to load your exam cards.");
  }

  return response.data;
}

export async function getClassExamCards(
  classListId: string,
): Promise<ExamCard[]> {
  const response = await apiClient<ApiResponse<ExamCard[]>>(
    `/exam-cards/class/${encodeURIComponent(classListId)}`,
  );

  if (!response.success || !Array.isArray(response.data)) {
    throw new Error("Unable to load class exam cards.");
  }

  return response.data;
}

export async function uploadMyExamCard(file: File): Promise<ExamCard> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient<ApiResponse<ExamCard>>("/exam-cards", {
    method: "POST",
    body: formData,
  });

  if (!response.success || !response.data) {
    throw new Error("The exam card upload could not be completed.");
  }

  return response.data;
}

export async function getMyExamCard(id: string): Promise<ExamCard> {
  const response = await apiClient<ApiResponse<ExamCard>>(
    `/exam-cards/${encodeURIComponent(id)}`,
  );

  if (!response.success || !response.data) {
    throw new Error("Unable to retrieve this exam card.");
  }

  return response.data;
}

export async function getExamCardDownload(
  id: string,
): Promise<ExamCardDownload> {
  const response = await apiClient<ApiResponse<ExamCardDownload>>(
    `/exam-cards/${encodeURIComponent(id)}/download`,
  );

  if (!response.success || !response.data?.downloadUrl) {
    throw new Error("Unable to generate the exam card download link.");
  }

  return response.data;
}
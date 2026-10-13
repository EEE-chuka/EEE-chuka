import { apiClient } from "@/lib/api/client";

import type {
  ApiResponse,
  ClassList,
  EligibleStudent,
  ExamCard,
} from "./types";

export async function getClassLists(): Promise<ClassList[]> {
  const response = await apiClient<ApiResponse<ClassList[]>>(
    "/academics/class-lists"
  );

  return response.data;
}

export async function getClassList(
  classListId: string
): Promise<ClassList> {
  const response = await apiClient<ApiResponse<ClassList>>(
    `/academics/class-lists/${classListId}`
  );

  return response.data;
}

export async function addEligibleStudent(
  classListId: string,
  name: string,
  registrationNumber: string
): Promise<EligibleStudent> {
  const response = await apiClient<ApiResponse<EligibleStudent>>(
    `/academics/class-lists/${classListId}/eligible-students`,
    {
      method: "POST",
      body: JSON.stringify({
        name,
        registrationNumber,
      }),
    }
  );

  return response.data;
}

export async function uploadClassList(
  classListId: string,
  file: File
): Promise<unknown> {
  const formData = new FormData();

  formData.append("file", file);

  return apiClient(
    `/academics/class-lists/${classListId}/eligible-students/upload`,
    {
      method: "POST",
      body: formData,
    }
  );
}

export async function getClassExamCards(
  classListId: string
): Promise<ExamCard[]> {
  const response = await apiClient<ApiResponse<ExamCard[]>>(
    `/exam-cards/class/${classListId}`
  );

  return response.data;
}

export async function getExamCardDownloadUrl(
  examCardId: string
): Promise<string> {
  const response = await apiClient<
    ApiResponse<{ url: string }>
  >(`/exam-cards/${examCardId}/download`);

  return response.data.url;
}

export async function getMyClass(): Promise<ClassList | null> {
  const response = await apiClient<ApiResponse<ClassList | null>>(
    "/academics/my-class"
  );

  return response.data;
}

export async function registerClass(
  programmeId: string,
  yearOfStudy: number,
  semester: number
): Promise<ClassList> {
  const response = await apiClient<ApiResponse<ClassList>>(
    "/academics/class-lists/register",
    {
      method: "POST",
      body: JSON.stringify({
        programmeId,
        yearOfStudy,
        semester,
      }),
    }
  );

  return response.data;
}

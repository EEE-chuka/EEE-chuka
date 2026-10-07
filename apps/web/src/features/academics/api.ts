import { apiClient } from "@/lib/api/client";
import type {
  ApiResponse,
  Department,
} from "./types";

export async function getDepartments(): Promise<Department[]> {
  const response = await apiClient<ApiResponse<Department[]>>(
    "/academics/departments"
  );

  return response.data;
}
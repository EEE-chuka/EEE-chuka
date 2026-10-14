import { apiClient } from "@/lib/api/client";
import type {
  ApiResponse,
  AuthUser,
  LoginResponse,
  StudentOnboardingResponse,
} from "./types";

export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await apiClient<ApiResponse<LoginResponse>>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
      }),
    }
  );

  return response.data;
}

export async function studentLogin(
  name: string,
  registrationNumber: string
): Promise<LoginResponse> {
  const response = await apiClient<ApiResponse<LoginResponse>>(
    "/auth/student/login",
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

export async function register(
  name: string,
  email: string,
  password: string
) {
  return apiClient("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password,
    }),
  });
}

export async function studentOnboard(
  name: string,
  registrationNumber: string
): Promise<StudentOnboardingResponse> {
  const response = await apiClient<
    ApiResponse<StudentOnboardingResponse>
  >("/auth/student/onboard", {
    method: "POST",
    body: JSON.stringify({
      name,
      registrationNumber,
    }),
  });

  return response.data;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient<ApiResponse<AuthUser>>(
    "/auth/me"
  );

  return response.data;
}
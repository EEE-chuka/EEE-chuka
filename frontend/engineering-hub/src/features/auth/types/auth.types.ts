
export interface StudentLoginInput {
  registrationNumber: string;
  password: string;
}

export interface StudentRegistrationInput {
  registrationNumber: string;
  password: string;
}

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginUserInput {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  platformRole: string;
  organizationRoles: string[];
  studentProfile: unknown;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    token: string;
    user: AuthUser;
  };
}

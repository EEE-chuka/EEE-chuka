export interface Department {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface Programme {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  department?: Department;
}

export interface AcademicYear {
  id: string;
  name: string;
  startYear: number;
  endYear: number;
}

export interface ClassList {
  id: string;
  programmeId: string;
  academicYearId: string;
  yearOfStudy: number;
  semester: number;
}

export interface EligibleStudent {
  id: string;
  registrationNumber: string;
  name: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}